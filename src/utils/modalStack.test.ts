import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hasOpenModal, pushModal, removeModal, resetModalStackForTest } from './modalStack'

type Listener = (event: {
  key: string
  preventDefault: () => void
  stopPropagation: () => void
  stopImmediatePropagation: () => void
}) => void

function createWindowStub() {
  const listeners = new Map<string, Set<Listener>>()
  return {
    addEventListener(type: string, fn: Listener) {
      let set = listeners.get(type)
      if (!set) {
        set = new Set()
        listeners.set(type, set)
      }
      set.add(fn)
    },
    removeEventListener(type: string, fn: Listener) {
      listeners.get(type)?.delete(fn)
    },
    dispatchKey(key: string) {
      const event = {
        key,
        preventDefault: vi.fn<() => void>(),
        stopPropagation: vi.fn<() => void>(),
        stopImmediatePropagation: vi.fn<() => void>(),
      }
      for (const fn of [...(listeners.get('keydown') ?? [])]) {
        fn(event)
      }
      return event
    },
  }
}

describe('modalStack', () => {
  let windowStub: ReturnType<typeof createWindowStub>
  const originalWindow = globalThis.window

  beforeEach(() => {
    windowStub = createWindowStub()
    Object.defineProperty(globalThis, 'window', {
      value: windowStub,
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    resetModalStackForTest()
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window
    } else {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
        writable: true,
      })
    }
  })

  it('closes the topmost modal first (LIFO) on Escape', () => {
    const order: string[] = []
    const popA = pushModal('modal-a', () => order.push('a'))
    const popB = pushModal('modal-b', () => order.push('b'))

    expect(hasOpenModal()).toBe(true)

    const ev1 = windowStub.dispatchKey('Escape')
    expect(order).toEqual(['b'])
    expect(ev1.preventDefault).toHaveBeenCalledTimes(1)

    popB()
    windowStub.dispatchKey('Escape')
    expect(order).toEqual(['b', 'a'])

    popA()
    expect(hasOpenModal()).toBe(false)
  })

  it('removes a modal cleanly via removeModal and ignores non-Escape keys', () => {
    const onClose = vi.fn<() => void>()
    pushModal('drawer', onClose)

    windowStub.dispatchKey('Enter')
    expect(onClose).not.toHaveBeenCalled()

    removeModal('drawer')
    expect(hasOpenModal()).toBe(false)

    windowStub.dispatchKey('Escape')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('tracks multi-layer LIFO Escape dismissal cleanly with hasOpenModal', () => {
    const closed: string[] = []
    expect(hasOpenModal()).toBe(false)

    const pop1 = pushModal('layer-1', () => closed.push('1'))
    const pop2 = pushModal('layer-2', () => closed.push('2'))
    const pop3 = pushModal('layer-3', () => closed.push('3'))
    expect(hasOpenModal()).toBe(true)

    windowStub.dispatchKey('Escape')
    expect(closed).toEqual(['3'])
    pop3()
    expect(hasOpenModal()).toBe(true)

    windowStub.dispatchKey('Escape')
    expect(closed).toEqual(['3', '2'])
    pop2()
    expect(hasOpenModal()).toBe(true)

    windowStub.dispatchKey('Escape')
    expect(closed).toEqual(['3', '2', '1'])
    pop1()
    expect(hasOpenModal()).toBe(false)
  })
})
