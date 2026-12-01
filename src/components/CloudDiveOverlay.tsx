import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../services/settings'

export type CloudDiveMode = 'cloud' | 'core' | 'return'

export interface CloudDiveOverlayProps {
  active: boolean
  mode: CloudDiveMode
  targetTitle: string
  targetSub: string
  ready?: boolean
  onMidpoint: () => void
  onDone: () => void
}

const MODE_LABELS: Record<CloudDiveMode, string> = {
  cloud: 'WINDPOST · DESCENDING',
  core: 'SUNSET-06 · CORE DESCENT',
  return: 'ORBITAL RETURN',
}

/**
 * 潜入过场：支持 cloud / core / return 三种模式与首帧 ready 握手协议。
 * 黑场最深处触发 onMidpoint 挂载目标世界，等待 ready === true（或 1800ms 超时兜底）再平滑淡出揭示。
 */
export function CloudDiveOverlay({
  active,
  mode,
  targetTitle,
  targetSub,
  ready = true,
  onMidpoint,
  onDone,
}: CloudDiveOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const depthRef = useRef<HTMLSpanElement>(null)
  const readyRef = useRef(ready)
  const onMidpointRef = useRef(onMidpoint)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    readyRef.current = ready
  }, [ready])

  useEffect(() => {
    onMidpointRef.current = onMidpoint
    onDoneRef.current = onDone
  }, [onMidpoint, onDone])

  useEffect(() => {
    if (!active) return
    const reduced = prefersReducedMotion() || document.querySelector('[data-motion="calm"]') !== null
    const fadeIn = reduced ? 70 : 180
    const minHold = reduced ? 80 : 220
    const maxHold = 1800
    const fadeOut = reduced ? 80 : 260
    let midpointAt: number | null = null
    let fadeOutStart: number | null = null
    let doneFired = false
    let rafId = 0
    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = now - start
      const root = rootRef.current

      if (midpointAt === null) {
        const opacity = Math.min(1, elapsed / fadeIn)
        if (root) root.style.opacity = opacity.toFixed(3)
        if (elapsed >= fadeIn) {
          midpointAt = now
          onMidpointRef.current()
        }
      } else if (fadeOutStart === null) {
        if (root) root.style.opacity = '1'
        const heldMs = now - midpointAt
        if (mode === 'core' && depthRef.current) {
          const progress = Math.min(1, heldMs / Math.max(1, minHold))
          depthRef.current.textContent = `${(6371.4 * progress).toFixed(1)} KM`
        }
        if (heldMs >= minHold && (readyRef.current || heldMs >= maxHold)) {
          fadeOutStart = now
        }
      } else {
        const outElapsed = now - fadeOutStart
        const opacity = Math.max(0, 1 - outElapsed / fadeOut)
        if (root) root.style.opacity = opacity.toFixed(3)
        if (!doneFired && outElapsed >= fadeOut) {
          doneFired = true
          onDoneRef.current()
          return
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [active, mode])

  if (!active) return null

  const glowStyle =
    mode === 'core'
      ? 'radial-gradient(circle at 50% 48%, rgba(255, 132, 68, 0.24), rgba(140, 42, 18, 0.1) 38%, rgba(4, 7, 15, 0.98) 72%)'
      : mode === 'return'
        ? 'radial-gradient(circle at 50% 46%, rgba(125, 211, 252, 0.2), rgba(30, 58, 138, 0.12) 40%, rgba(4, 7, 15, 0.98) 74%)'
        : 'radial-gradient(circle at 50% 46%, rgba(242, 194, 139, 0.18), rgba(22, 36, 72, 0.14) 40%, rgba(4, 7, 15, 0.98) 74%)'

  return (
    <div
      aria-live="polite"
      className="pointer-events-auto fixed inset-0 z-[95] flex items-center justify-center bg-[#04070f] px-6 text-center"
      ref={rootRef}
      style={{ opacity: 0, backgroundImage: glowStyle }}
    >
      <div className="max-w-md space-y-2.5">
        <div className="font-mono text-[10.5px] tracking-[0.28em] text-signal/85 uppercase">
          {MODE_LABELS[mode]}
        </div>
        <div className="font-serif text-[26px] font-light tracking-[0.12em] text-[#fff8ee] sm:text-[32px]">
          {targetTitle}
        </div>
        <div className="font-serif text-[13px] tracking-[0.06em] text-white/65">
          {targetSub}
        </div>
        {mode === 'core' && (
          <div className="pt-2 font-mono text-[12px] tracking-[0.22em] text-[#ffb98a]">
            DEPTH <span ref={depthRef}>0.0 KM</span>
          </div>
        )}
      </div>
    </div>
  )
}
