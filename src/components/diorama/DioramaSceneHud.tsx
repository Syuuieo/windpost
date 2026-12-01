import { useState } from 'react'
import type { DioramaProgressSnapshot, DioramaSceneMeta } from '../../scenes/diorama/types'
import type { DioramaSceneId } from '../../services/albumStorage'
import { TouchControls } from '../TouchControls'

interface DioramaSceneHudProps {
  toast: string | null
  isCinemaHidden: boolean
  immersive: boolean
  walkMode: boolean
  flightMode: boolean
  pendingShot: boolean
  albumOpen: boolean
  sceneId: DioramaSceneId
  activeMeta: DioramaSceneMeta
  progress: DioramaProgressSnapshot
  touchControlsVisible: boolean
  onTriggerEncounter: (id: string) => void
  onGuideNext: () => void
  onTouchMove: (x: number, y: number) => void
  onTouchLook: (x: number, y: number) => void
  onFlightVertical: (dir: -1 | 0 | 1) => void
}

export function DioramaSceneHud({
  toast,
  isCinemaHidden,
  immersive,
  walkMode,
  flightMode,
  pendingShot,
  albumOpen,
  sceneId,
  activeMeta,
  progress,
  touchControlsVisible,
  onTriggerEncounter,
  onGuideNext,
  onTouchMove,
  onTouchLook,
  onFlightVertical,
}: DioramaSceneHudProps) {
  const [walkListOpen, setWalkListOpen] = useState(false)

  return (
    <>
      {toast && !isCinemaHidden && (
        <div className="pointer-events-none fixed left-1/2 top-[132px] z-30 w-max max-w-[90vw] -translate-x-1/2 sm:top-[124px]">
          <div className="cinema-surface animate-fade-in flex items-center gap-2 rounded-full border-signal/35 px-4 py-1.5">
            <span className="cinema-gem h-1.5 w-1.5 bg-signal" />
            <span className="font-serif text-[12px] tracking-[0.04em] text-[#fff8ee]">{toast}</span>
          </div>
        </div>
      )}

      {immersive && !walkMode && !isCinemaHidden && !pendingShot && !albumOpen && (
        <>
          <div className="pointer-events-none fixed inset-x-5 top-[15%] z-20 flex flex-col gap-3 sm:inset-x-10 sm:top-[22%] sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-[360px]">
              <p className="font-mono text-[10.5px] tracking-[0.26em] text-sky-200/75 uppercase">
                {sceneId === 'agra' ? 'AGRA · TAJ MAHAL DAWN BLUSH' : activeMeta.region}
              </p>
              <h2 className="mt-1.5 font-serif text-[28px] font-normal tracking-[0.06em] text-[#fffdf6] drop-shadow-[0_2px_18px_rgba(4,12,34,0.85)] sm:text-[40px]">
                {activeMeta.title}
              </h2>
              <p className="mt-1 font-serif text-[14px] italic tracking-[0.03em] text-sky-100/85 drop-shadow-[0_2px_10px_rgba(4,12,34,0.8)] sm:text-[17px]">
                {sceneId === 'agra' ? 'Marble holds the blush of dawn.' : activeMeta.city}
              </p>
              <p className="mt-2 font-serif text-[12px] tracking-[0.06em] text-white/75 drop-shadow-[0_1px_8px_rgba(0,0,0,0.7)]">
                {sceneId === 'agra' ? '晨光很轻，白玉与长池记住了整座拂晓。' : activeMeta.tempDusk}
              </p>
            </div>

            <div className="pointer-events-auto w-full max-w-[240px] rounded-2xl border border-white/16 bg-[#06112a]/55 p-3 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:w-56 sm:p-3.5">
              <div className="flex items-center justify-between border-b border-white/12 pb-2">
                <span className="font-serif text-[13px] tracking-[0.08em] text-[#fff8ee]">奇遇探索</span>
                <span className="font-mono text-[11px] text-signal">
                  {String(progress.discovered).padStart(2, '0')} / {String(progress.total).padStart(2, '0')}
                </span>
              </div>
              <ul className="mt-2 space-y-1 sm:mt-2.5 sm:space-y-1.5">
                {progress.encounters.map((goal, idx) => (
                  <li key={goal.id}>
                    <button
                      type="button"
                      onClick={() => onTriggerEncounter(goal.id)}
                      title={goal.hint}
                      className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-serif text-[12px] transition ${
                        goal.done
                          ? 'bg-signal/16 text-signal'
                          : 'text-white/85 hover:bg-white/[0.08] hover:text-[#fff8ee]'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-white/55">0{idx + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                      {goal.done && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal shadow-[0_0_8px_rgba(242,194,139,0.9)]" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 border-t border-white/10 pt-2 font-serif text-[10.5px] text-white/55">
                轻触画面，或选择一场奇遇。
              </p>
            </div>
          </div>

          <p className="pointer-events-none fixed bottom-16 left-6 z-20 hidden max-w-[260px] font-serif text-[12px] leading-[1.7] text-white/75 drop-shadow-[0_1px_10px_rgba(0,0,0,0.85)] sm:bottom-8 sm:left-10 sm:block">
            {activeMeta.loreNote}
          </p>
        </>
      )}

      {immersive && walkMode && !isCinemaHidden && !pendingShot && !albumOpen && (
        <div className="fixed left-3 top-[4.25rem] z-30 flex flex-col items-start gap-1.5 sm:left-6 sm:top-[4.5rem]">
          <button
            type="button"
            onClick={() => setWalkListOpen((prev) => !prev)}
            aria-expanded={walkListOpen}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-[#060a14]/65 px-3 py-1 font-serif text-[11.5px] text-[#fff8ee]/90 backdrop-blur-2xl transition hover:border-signal/55 hover:text-signal"
          >
            <span>奇遇探索</span>
            <span className="font-mono text-[10.5px] text-signal">
              {String(progress.discovered).padStart(2, '0')}/{String(progress.total).padStart(2, '0')}
            </span>
            <span className="text-[10px] text-white/50">{walkListOpen ? '▴' : '▾'}</span>
          </button>

          {walkListOpen && (
            <div className="w-56 rounded-2xl border border-signal/25 bg-[#060a14]/88 p-2.5 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
              <ul className="space-y-1">
                {progress.encounters.map((goal, idx) => (
                  <li key={goal.id}>
                    <button
                      type="button"
                      onClick={() => onTriggerEncounter(goal.id)}
                      title={goal.hint}
                      className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-serif text-[12px] transition ${
                        goal.done
                          ? 'bg-signal/16 text-signal'
                          : 'text-white/85 hover:bg-white/[0.08] hover:text-[#fff8ee]'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-white/55">0{idx + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                      {goal.done && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal shadow-[0_0_8px_rgba(242,194,139,0.9)]" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onGuideNext}
                className="mt-2 w-full rounded-xl border border-signal/35 bg-signal/12 px-2.5 py-1.5 font-serif text-[11.5px] text-signal transition hover:bg-signal/22"
              >
                指引下一处 →
              </button>
            </div>
          )}
        </div>
      )}

      {touchControlsVisible && (
        <TouchControls
          visible
          flightMode={flightMode}
          onMove={onTouchMove}
          onLook={onTouchLook}
          onFlightVertical={onFlightVertical}
        />
      )}
    </>
  )
}
