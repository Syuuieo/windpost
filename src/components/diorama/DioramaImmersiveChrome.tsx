import { useEffect } from 'react'
import type { DioramaSceneId } from '../../services/albumStorage'
import type { DioramaProgressSnapshot, DioramaSceneMeta } from '../../scenes/diorama/types'
import type { VisionEcho } from '../../types/vision'
import { pushModal } from '../../utils/modalStack'
import { IconEye, IconMic, IconMusic, IconPause, IconPlay, IconReset, IconWind } from '../icons/UiIcons'
import { WorldEchoDrawer } from '../WorldEchoDrawer'

interface DioramaImmersiveChromeProps {
  immersive: boolean
  isCinemaHidden: boolean
  pendingShot: boolean
  albumOpen: boolean
  onExitWorld?: () => void
  activeMeta: DioramaSceneMeta
  progress: DioramaProgressSnapshot
  worldMenuOpen: boolean
  onWorldMenuOpenChange: (open: boolean) => void
  toolsOpen: boolean
  onToolsOpenChange: (open: boolean) => void
  sceneId: DioramaSceneId
  stamps: DioramaSceneId[]
  curatedScenes: readonly DioramaSceneMeta[]
  onSelectScene: (sceneId: DioramaSceneId) => void
  radioCode: string | null
  worldTitle?: string
  muted: boolean
  onEchoPublished?: (echo: VisionEcho) => void
  harpOpen: boolean
  onToggleHarp: () => void
  micUnavailable: boolean
  breathOn: boolean
  onToggleBreath: () => void
  onStartManualWind: () => void
  onStopManualWind: () => void
  flowPaused: boolean
  onToggleFlowPaused: () => void
  albumCount: number
  onOpenAlbum: () => void
  vantageLabel: string | null
  onTeleportVantage: () => void
  viewfinder: boolean
  onToggleViewfinder: () => void
  onToggleCinema: () => void
  onResetView: () => void
}

export function DioramaImmersiveChrome({
  immersive,
  isCinemaHidden,
  pendingShot,
  albumOpen,
  onExitWorld,
  activeMeta,
  progress,
  worldMenuOpen,
  onWorldMenuOpenChange,
  toolsOpen,
  onToolsOpenChange,
  sceneId,
  stamps,
  curatedScenes,
  onSelectScene,
  radioCode,
  worldTitle,
  muted,
  onEchoPublished,
  harpOpen,
  onToggleHarp,
  micUnavailable,
  breathOn,
  onToggleBreath,
  onStartManualWind,
  onStopManualWind,
  flowPaused,
  onToggleFlowPaused,
  albumCount,
  onOpenAlbum,
  vantageLabel,
  onTeleportVantage,
  viewfinder,
  onToggleViewfinder,
  onToggleCinema,
  onResetView,
}: DioramaImmersiveChromeProps) {
  useEffect(() => {
    if (!worldMenuOpen && !toolsOpen) return
    return pushModal('diorama-chrome-menu', () => {
      onWorldMenuOpenChange(false)
      onToolsOpenChange(false)
    })
  }, [worldMenuOpen, toolsOpen, onWorldMenuOpenChange, onToolsOpenChange])

  return (
    <>
      {immersive && !isCinemaHidden && !pendingShot && !albumOpen && (
        <>
          {(worldMenuOpen || toolsOpen) && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="关闭菜单"
              onClick={() => {
                onWorldMenuOpenChange(false)
                onToolsOpenChange(false)
              }}
              className="fixed inset-0 z-[60] cursor-default bg-transparent"
            />
          )}
          {/* 左上角极简返回 + 6 城下拉切换 + 奇遇进度点 */}
          <div className="fixed left-3 top-4 z-[65] flex flex-col items-start gap-2 sm:left-6 sm:top-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {onExitWorld && (
                <button
                  type="button"
                  onClick={onExitWorld}
                  className="flex min-h-9 items-center gap-1.5 rounded-full border border-white/16 bg-[#060a14]/65 px-3 py-1 font-serif text-[11.5px] text-[#fff8ee]/90 backdrop-blur-2xl transition hover:border-signal/60 hover:text-signal"
                >
                  <span>←</span>
                  <span className="sm:hidden">返回</span>
                  <span className="hidden sm:inline">返回地球</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onWorldMenuOpenChange(!worldMenuOpen)
                  onToolsOpenChange(false)
                }}
                aria-expanded={worldMenuOpen}
                className="flex min-h-9 items-center gap-2 rounded-full border border-signal/30 bg-[#060a14]/65 px-3.5 py-1 font-serif text-[12px] tracking-[0.04em] text-[#fff8ee] backdrop-blur-2xl transition hover:border-signal/65"
              >
                <span className="cinema-gem h-1.5 w-1.5 shrink-0 bg-signal" />
                <span className="max-w-[46vw] truncate sm:max-w-none">{activeMeta.title}</span>
                <span className="flex items-center gap-1 pl-0.5">
                  {progress.encounters.map((g) => (
                    <span
                      key={g.id}
                      className={`h-1.5 w-1.5 rounded-full transition ${
                        g.done ? 'bg-signal shadow-[0_0_6px_rgba(242,194,139,0.9)]' : 'bg-white/25'
                      }`}
                    />
                  ))}
                </span>
                <span className="text-[10px] text-white/55">▾</span>
              </button>
            </div>

            {worldMenuOpen && (
              <div className="max-h-[65dvh] w-60 overflow-y-auto rounded-2xl border border-signal/25 bg-[#060a14]/88 p-1.5 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
                {curatedScenes.map((item) => {
                  const active = item.id === sceneId
                  const hasStamp = stamps.includes(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectScene(item.id)
                        onWorldMenuOpenChange(false)
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left font-serif text-[12px] transition ${
                        active
                          ? 'bg-signal/18 text-signal'
                          : 'text-white/80 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="truncate">{item.title}</span>
                      {hasStamp && <span className="cinema-gem h-1.5 w-1.5 shrink-0 bg-signal" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* 右上角：奇境回声 + 折叠工具箱 */}
          <div className="fixed right-3 top-4 z-[65] flex flex-col items-end gap-2 sm:right-6 sm:top-5">
            <div className="flex flex-col items-end gap-1.5 sm:flex-row sm:items-center">
              <div className="order-2 sm:order-1">
                <WorldEchoDrawer
                  code={radioCode}
                  title={worldTitle ?? `${activeMeta.city} · ${activeMeta.title}`}
                  muted={muted}
                  onEchoPublished={onEchoPublished}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onToolsOpenChange(!toolsOpen)
                  onWorldMenuOpenChange(false)
                }}
                aria-expanded={toolsOpen}
                className={`order-1 flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 font-serif text-[12px] backdrop-blur-2xl transition sm:order-2 ${
                  toolsOpen
                    ? 'border-signal/65 bg-signal/18 text-signal'
                    : 'border-white/16 bg-[#060a14]/65 text-[#fff8ee]/90 hover:border-signal/55 hover:text-signal'
                }`}
              >
                <span>工具</span>
                <span className="text-[10px] opacity-70">▾</span>
              </button>
            </div>

            {toolsOpen && (
              <div className="flex w-44 flex-col gap-1 rounded-2xl border border-signal/25 bg-[#060a14]/88 p-1.5 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
                <button
                  type="button"
                  onClick={() => {
                    onToggleHarp()
                    onToolsOpenChange(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                >
                  <span className="flex items-center gap-1.5"><IconMusic /><span>奇境乐台</span></span>
                  <span className="text-[10px] text-white/45">{harpOpen ? '开' : '15键'}</span>
                </button>
                {!micUnavailable ? (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleBreath()
                      onToolsOpenChange(false)
                    }}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                  >
                    <span className="flex items-center gap-1.5"><IconMic /><span>吹气生风</span></span>
                    <span className="text-[10px] text-white/45">{breathOn ? '开' : '关'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault()
                      onStartManualWind()
                    }}
                    onPointerUp={onStopManualWind}
                    onPointerLeave={onStopManualWind}
                    onPointerCancel={onStopManualWind}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-signal transition hover:bg-white/[0.06]"
                  >
                    <span className="flex items-center gap-1.5"><IconWind /><span>按住起风</span></span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onToggleFlowPaused()
                    onToolsOpenChange(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                >
                  <span className="flex items-center gap-1.5">
                    {flowPaused ? <IconPlay /> : <IconPause />}
                    <span>{flowPaused ? '继续场景' : '定格画面'}</span>
                  </span>
                  <span className="text-[10px] text-white/45">{flowPaused ? '已暂停' : '暂停'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAlbum()
                    onToolsOpenChange(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                >
                  <span>纪念册</span>
                  <span className="font-mono text-[10px] text-signal">{albumCount}</span>
                </button>
                {vantageLabel && (
                  <button
                    type="button"
                    onClick={onTeleportVantage}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                  >
                    <span>{vantageLabel}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onToggleViewfinder()
                    onToolsOpenChange(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                >
                  <span>取景摄影</span>
                  <span className="text-[10px] text-white/45">{viewfinder ? '开' : '关'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetView()
                    onToolsOpenChange(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                >
                  <span className="flex items-center gap-1.5"><IconReset /><span>重置视角</span></span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleCinema()
                    onToolsOpenChange(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-left font-serif text-[12px] text-white/85 transition hover:bg-white/[0.06] hover:text-signal"
                >
                  <span className="flex items-center gap-1.5"><IconEye /><span>纯享模式</span></span>
                  <span className="font-mono text-[10px] text-white/45">H</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

    </>
  )
}
