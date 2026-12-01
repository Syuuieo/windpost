interface ModalEntry {
  id: string
  onClose: () => void
}

const stack: ModalEntry[] = []
const listeners = new Set<() => void>()
let listening = false

function notify() {
  listeners.forEach((fn) => {
    try {
      fn()
    } catch {
      /* ignore */
    }
  })
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || stack.length === 0) return
  const top = stack[stack.length - 1]
  if (!top) return
  event.preventDefault()
  event.stopPropagation()
  top.onClose()
}

function syncWindowListener() {
  if (typeof window === 'undefined') return
  if (stack.length > 0 && !listening) {
    window.addEventListener('keydown', handleKeyDown, true)
    listening = true
  } else if (stack.length === 0 && listening) {
    window.removeEventListener('keydown', handleKeyDown, true)
    listening = false
  }
}

export function pushModal(id: string, onClose: () => void): () => void {
  const existingIdx = stack.findIndex((entry) => entry.id === id)
  if (existingIdx >= 0) stack.splice(existingIdx, 1)
  stack.push({ id, onClose })
  syncWindowListener()
  notify()
  return () => removeModal(id)
}

export function removeModal(id: string): void {
  const idx = stack.findIndex((entry) => entry.id === id)
  if (idx < 0) return
  stack.splice(idx, 1)
  syncWindowListener()
  notify()
}

export function hasOpenModal(): boolean {
  return stack.length > 0
}

export function subscribeModalStack(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function resetModalStackForTest(): void {
  stack.length = 0
  syncWindowListener()
  notify()
}
