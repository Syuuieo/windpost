import { WindChimeHarp, type ChimeTimbre } from '../prologue/WindChimeHarp'

interface DioramaFloatingHarpProps {
  open: boolean
  pendingShot: boolean
  albumOpen: boolean
  isCinemaHidden: boolean
  onClose: () => void
  onPlayNote: (noteIndex: number, freq: number, colorHex: string, timbre: ChimeTimbre) => void
}

export function DioramaFloatingHarp({
  open,
  pendingShot,
  albumOpen,
  isCinemaHidden,
  onClose,
  onPlayNote,
}: DioramaFloatingHarpProps) {
  if (!open || pendingShot || albumOpen) return null
  return (
    <div
      className={`pointer-events-none fixed inset-x-3 bottom-[max(7.6rem,calc(env(safe-area-inset-bottom)+7rem))] z-[35] flex justify-center transition-opacity duration-500 min-[1400px]:bottom-[84px] ${
        isCinemaHidden ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className={isCinemaHidden ? 'pointer-events-none w-full max-w-[680px]' : 'w-full max-w-[680px]'}>
        <WindChimeHarp open={open} onClose={onClose} onPlayNote={onPlayNote} docked={false} />
      </div>
    </div>
  )
}
