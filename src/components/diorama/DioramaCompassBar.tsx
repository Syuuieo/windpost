import { forwardRef, useImperativeHandle, useRef } from 'react'
import { computeRelativeBearing, normalizeAngleDiff } from './compassMath'

export interface CompassEncounterMarker {
  id: string
  title: string
  x: number
  z: number
  done: boolean
}

export interface DioramaCompassHandle {
  updatePose: (x: number, z: number, yaw: number, y?: number) => void
}

interface DioramaCompassBarProps {
  visible: boolean
  flightMode: boolean
  markers: CompassEncounterMarker[]
  echoCount?: number
}

const CARDINALS: { label: string; deg: number }[] = [
  { label: 'N', deg: 0 },
  { label: 'E', deg: 90 },
  { label: 'S', deg: 180 },
  { label: 'W', deg: 270 },
]

export const DioramaCompassBar = forwardRef<DioramaCompassHandle, DioramaCompassBarProps>(
  function DioramaCompassBar({ visible, flightMode, markers, echoCount = 0 }, ref) {
    const headingRef = useRef<HTMLSpanElement>(null)
    const altRef = useRef<HTMLSpanElement>(null)
    const cardinalRefs = useRef<(HTMLSpanElement | null)[]>([])
    const markerRefs = useRef<(HTMLSpanElement | null)[]>([])
    const markersRef = useRef(markers)
    markersRef.current = markers

    useImperativeHandle(
      ref,
      () => ({
        updatePose(x: number, z: number, yaw: number, y = 1.7) {
          const headingDeg = (((yaw * 180) / Math.PI) % 360 + 360) % 360
          if (headingRef.current) {
            headingRef.current.textContent = `${String(Math.round(headingDeg)).padStart(3, '0')}°`
          }
          if (altRef.current) {
            altRef.current.textContent = `ALT ${y.toFixed(1)}m`
          }
          CARDINALS.forEach((c, idx) => {
            const el = cardinalRefs.current[idx]
            if (!el) return
            const rel = normalizeAngleDiff(c.deg - headingDeg)
            const clamped = Math.max(-75, Math.min(75, rel))
            const pct = 50 + (clamped / 75) * 44
            el.style.left = `${pct}%`
            el.style.opacity = Math.abs(rel) <= 72 ? '0.85' : '0'
          })
          markersRef.current.forEach((m, idx) => {
            const el = markerRefs.current[idx]
            if (!el) return
            const { bearingDeg, distance } = computeRelativeBearing(x, z, yaw, m.x, m.z)
            const clamped = Math.max(-75, Math.min(75, bearingDeg))
            const pct = 50 + (clamped / 75) * 44
            el.style.left = `${pct}%`
            el.style.opacity = m.done ? '0.28' : Math.abs(bearingDeg) <= 75 ? '1' : '0.45'
            el.title = `${m.title} (${Math.round(distance)}m)`
          })
        },
      }),
      [],
    )

    if (!visible) return null

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-4 z-20 hidden -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/14 bg-[#060a14]/58 px-3.5 py-1.5 backdrop-blur-xl md:flex"
      >
        <span ref={headingRef} className="w-8 font-mono text-[10px] tracking-[0.08em] text-signal">
          000°
        </span>
        <div className="relative h-4 w-44 overflow-hidden border-x border-white/12">
          <span className="absolute left-1/2 top-0 h-1.5 w-px -translate-x-1/2 bg-signal/80" />
          {CARDINALS.map((c, idx) => (
            <span
              key={c.label}
              ref={(el) => {
                cardinalRefs.current[idx] = el
              }}
              className="absolute top-0.5 -translate-x-1/2 font-mono text-[9.5px] text-white/65"
              style={{ left: '50%', opacity: 0 }}
            >
              {c.label}
            </span>
          ))}
          {markers.map((m, idx) => (
            <span
              key={m.id}
              ref={(el) => {
                markerRefs.current[idx] = el
              }}
              className={`absolute bottom-0.5 h-1.5 w-1.5 -translate-x-1/2 rotate-45 ${
                m.done ? 'bg-white/35' : 'bg-signal shadow-[0_0_6px_rgba(242,194,139,0.95)]'
              }`}
              style={{ left: '50%', opacity: 0 }}
            />
          ))}
        </div>
        {flightMode && (
          <span ref={altRef} className="font-mono text-[10px] tracking-[0.06em] text-sky-200/85">
            ALT 1.7m
          </span>
        )}
        {echoCount > 0 && (
          <span className="font-mono text-[9.5px] text-sky-200/75">回声 {echoCount}</span>
        )}
      </div>
    )
  },
)
