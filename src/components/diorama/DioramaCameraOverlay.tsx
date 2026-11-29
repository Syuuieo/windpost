import type { AlbumEntry } from '../../services/albumStorage'
import { moodBadgeLabel } from './albumFormat'

interface DioramaCameraOverlayProps {
  shutterFlash: boolean
  viewfinder: boolean
  pendingShot: boolean
  albumOpen: boolean
  isCinemaHidden: boolean
  city: string
  mood: AlbumEntry['mood']
}

export function DioramaCameraOverlay({
  shutterFlash,
  viewfinder,
  pendingShot,
  albumOpen,
  isCinemaHidden,
  city,
  mood,
}: DioramaCameraOverlayProps) {
  return (
    <>
      {shutterFlash && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-white/55 transition-opacity duration-200" />
      )}

      {viewfinder && !pendingShot && !albumOpen && !isCinemaHidden && (
        <div className="pointer-events-none fixed inset-x-5 top-6 bottom-16 z-20 sm:inset-14">
          <span className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2 border-signal/80" />
          <span className="absolute right-0 top-0 h-7 w-7 border-r-2 border-t-2 border-signal/80" />
          <span className="absolute bottom-0 left-0 h-7 w-7 border-b-2 border-l-2 border-signal/80" />
          <span className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2 border-signal/80" />
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-20">
            <div className="border-b border-r border-white/50" />
            <div className="border-b border-r border-white/50" />
            <div className="border-b border-white/50" />
            <div className="border-b border-r border-white/50" />
            <div className="border-b border-r border-white/50" />
            <div className="border-b border-white/50" />
          </div>
          <div className="hud-ink absolute left-3 top-3 font-mono text-[10.5px] tracking-[0.2em] text-signal">
            REC · 35MM · {city} · {moodBadgeLabel(mood)}
          </div>
        </div>
      )}
    </>
  )
}
