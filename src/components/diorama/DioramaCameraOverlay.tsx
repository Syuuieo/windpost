import type { DioramaFilter, DioramaZoomPreset } from '../../scenes/diorama/types'
import type { AlbumEntry } from '../../services/albumStorage'
import { moodBadgeLabel } from './albumFormat'
import { FILTER_OPTIONS, ZOOM_OPTIONS } from './dioramaOptions'

interface DioramaCameraOverlayProps {
  shutterFlash: boolean
  viewfinder: boolean
  pendingShot: boolean
  albumOpen: boolean
  isCinemaHidden: boolean
  city: string
  mood: AlbumEntry['mood']
  zoomPreset: DioramaZoomPreset
  photoFilter: DioramaFilter
  onZoomChange: (preset: DioramaZoomPreset) => void
  onFilterChange: (filter: DioramaFilter) => void
}

export function DioramaCameraOverlay({
  shutterFlash,
  viewfinder,
  pendingShot,
  albumOpen,
  isCinemaHidden,
  city,
  mood,
  zoomPreset,
  photoFilter,
  onZoomChange,
  onFilterChange,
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
          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-white/16 bg-[#060a14]/75 px-3 py-1.5 backdrop-blur-xl">
            <div className="flex items-center gap-1">
              {ZOOM_OPTIONS.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => onZoomChange(z.id)}
                  className={`rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                    zoomPreset === z.id
                      ? 'bg-signal font-medium text-[#170f07]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
            <span className="h-3.5 w-px bg-white/15" />
            <div className="flex items-center gap-1">
              {FILTER_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onFilterChange(f.id)}
                  className={`rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                    photoFilter === f.id
                      ? 'bg-sky-400/25 text-sky-200'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
