import type { RefObject } from 'react'
import type { DioramaSceneId } from '../../services/albumStorage'
import type {
  DioramaFilter,
  DioramaMood,
  DioramaSceneMeta,
  DioramaZoomPreset,
} from '../../scenes/diorama/types'
import { FILTER_OPTIONS, MOOD_OPTIONS, ZOOM_OPTIONS } from './dioramaOptions'

interface DioramaDockProps {
  immersive: boolean
  pendingShot: boolean
  albumOpen: boolean
  isCinemaHidden: boolean
  walkMode: boolean
  flightMode: boolean
  coarsePointer: boolean
  mood: DioramaMood
  timeHour: number
  weather: string
  riding: boolean
  rideAvailable: boolean
  flowPaused: boolean
  harpOpen: boolean
  viewfinder: boolean
  zoomPreset: DioramaZoomPreset
  filmFilter: DioramaFilter
  sceneId: DioramaSceneId
  stamps: DioramaSceneId[]
  scenes: readonly DioramaSceneMeta[]
  sceneSwitcherRef: RefObject<HTMLDivElement | null>
  handleToggleWalkMode: () => void
  handleToggleFlightMode: () => void
  takePhoto: () => void
  onMoodChange: (mood: DioramaMood) => void
  onTimeChange: (hour: number) => void
  onCycleWeather: () => void
  onToggleRiding: () => void
  onToggleFlowPaused: () => void
  onToggleViewfinder: () => void
  onZoomPreset: (preset: DioramaZoomPreset) => void
  onFilmFilter: (filter: DioramaFilter) => void
  onSelectScene: (sceneId: DioramaSceneId) => void
}

export function DioramaDock({
  immersive,
  pendingShot,
  albumOpen,
  isCinemaHidden,
  walkMode,
  flightMode,
  coarsePointer,
  mood,
  timeHour,
  weather,
  riding,
  rideAvailable,
  flowPaused,
  harpOpen,
  viewfinder,
  zoomPreset,
  filmFilter,
  sceneId,
  stamps,
  scenes,
  sceneSwitcherRef,
  handleToggleWalkMode,
  handleToggleFlightMode,
  takePhoto,
  onMoodChange,
  onTimeChange,
  onCycleWeather,
  onToggleRiding,
  onToggleFlowPaused,
  onToggleViewfinder,
  onZoomPreset,
  onFilmFilter,
  onSelectScene,
}: DioramaDockProps) {
  return (
    <>
      {/* 底部控制区：immersive 模式下采用美术馆级单行极简胶囊；非 immersive 保持完整控制栏 */}
      {immersive ? (
        !pendingShot &&
        !albumOpen && (
          <div
            className={`pointer-events-none fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 transition-opacity duration-500 ${
              isCinemaHidden ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {!walkMode && (
              <button
                type="button"
                onClick={handleToggleWalkMode}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-signal/55 bg-[#06112a]/75 px-5 py-2 font-serif text-[13px] tracking-[0.06em] text-[#fff8ee] shadow-[0_12px_36px_-8px_rgba(0,0,0,0.9)] backdrop-blur-2xl transition hover:border-signal hover:bg-signal/20"
              >
                <span>按</span>
                <kbd className="rounded border border-white/30 bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-signal">
                  N
                </kbd>
                <span>走进场景漫步</span>
              </button>
            )}
            <div
              className={`no-scrollbar flex h-10 max-w-[calc(100vw-24px)] items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-[#060a14]/65 px-2.5 backdrop-blur-2xl ${
                isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <div className="flex shrink-0 items-center rounded-full bg-white/[0.04] p-0.5">
                {MOOD_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      onMoodChange(option.id)
                    }}
                    className={`rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                      mood === option.id
                        ? 'bg-signal font-medium text-[#170f07]'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {option.label.slice(0, 1)}
                  </button>
                ))}
              </div>

              <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <input
                  type="range"
                  min={5}
                  max={23.5}
                  step={0.1}
                  value={timeHour}
                  aria-label="24 小时太阳时刻"
                  onChange={(e) => {
                    onTimeChange(Number(e.target.value))
                  }}
                  className="h-1 w-16 cursor-pointer accent-[#f2c28b]"
                />
                <span className="w-8 font-mono text-[10px] text-white/60">
                  {`${String(Math.floor(timeHour)).padStart(2, '0')}:${String(Math.round((timeHour % 1) * 60) % 60).padStart(2, '0')}`}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  onCycleWeather()
                }
                title="切换天气：晴 / 雨 / 雪"
                className={`shrink-0 rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                  weather === 'clear'
                    ? 'text-white/72 hover:text-white'
                    : 'bg-sky-400/18 text-sky-200'
                }`}
              >
                {weather === 'rain' ? '雨' : weather === 'snow' ? '雪' : '晴'}
              </button>

              <span className="h-3.5 w-px shrink-0 bg-white/15" />

              {rideAvailable && (
                <button
                  type="button"
                  onClick={() => onToggleRiding()}
                  aria-pressed={riding}
                  title="登上或离开当前城市的游船甲板"
                  className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                    riding ? 'bg-signal/22 text-signal' : 'text-white/75 hover:text-signal'
                  }`}
                >
                  {riding ? '下船' : '登船'}
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleWalkMode}
                aria-pressed={walkMode}
                title="切换观景 / 走进漫步 (N)"
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 font-serif text-[11px] transition ${
                  walkMode ? 'text-emerald-200' : 'text-signal'
                }`}
              >
                {walkMode ? (coarsePointer ? '← 观景' : '← 观景 (N)') : '漫步'}
              </button>
              {walkMode && (
                <button
                  type="button"
                  onClick={handleToggleFlightMode}
                  aria-pressed={flightMode}
                  title="御风飞行 (F)"
                  className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                    flightMode ? 'bg-sky-400/20 text-sky-200' : 'text-white/75 hover:text-sky-200'
                  }`}
                >
                  {flightMode ? '降落' : coarsePointer ? '飞行' : '飞行 (F)'}
                </button>
              )}
              <button
                type="button"
                aria-pressed={flowPaused}
                onClick={() => onToggleFlowPaused()}
                title={flowPaused ? '恢复场景流动' : '暂停场景流动'}
                className={`hidden shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-serif text-[11px] transition sm:inline-block ${
                  flowPaused ? 'bg-sky-400/20 text-sky-200' : 'text-white/75 hover:text-sky-200'
                }`}
              >
                {flowPaused ? '▶ 继续' : '⏸ 定格'}
              </button>
              <button
                type="button"
                onClick={takePhoto}
                className="shrink-0 whitespace-nowrap rounded-full bg-signal px-3 py-1 font-serif text-[11px] font-medium text-[#170f07] transition hover:brightness-105 active:scale-95"
              >
                拍下纪念
              </button>
            </div>
          </div>
        )
      ) : (
        <div
          className={`pointer-events-none fixed inset-x-3 bottom-[max(3.6rem,calc(env(safe-area-inset-bottom)+3rem))] z-20 flex flex-col items-center gap-2 transition-opacity duration-500 ${
            isCinemaHidden ? 'opacity-0' : 'opacity-100'
          }`}
        >

        {flightMode && !pendingShot && !albumOpen && !harpOpen && (
          <div
            className={`cinema-surface-soft flex items-center gap-2 rounded-full border-sky-300/45 px-3.5 py-1 backdrop-blur-md ${
              isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.95)]" />
            <span className="font-serif text-[11px] tracking-[0.04em] text-[#fff8ee]/94">
              {coarsePointer
                ? '左摇杆移动 · 右摇杆转向 · 点击「降落」返回地面'
                : 'WASD 飞行 · Space/R 攀升 · Q 下降 · F 降落'}
            </span>
          </div>
        )}

        {walkMode && !flightMode && !pendingShot && !albumOpen && !harpOpen && (
          <div
            className={`cinema-surface-soft flex items-center gap-2 rounded-full border-signal/40 px-3.5 py-1 backdrop-blur-md ${
              isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" />
            <span className="font-serif text-[11px] tracking-[0.04em] text-[#fff8ee]/92">
              {coarsePointer
                ? '左摇杆移动 · 右摇杆视角 · 点击奇遇 · 拖拽也可环顾'
                : '拖拽 360° 环顾 · WASD 漫步 · 双击 Space/F 飞行 · N 切换电影全景'}
            </span>
          </div>
        )}

        {viewfinder && !pendingShot && !albumOpen && !harpOpen && (
          <div
            className={`cinema-surface-soft flex flex-wrap items-center justify-center gap-2 rounded-full px-3.5 py-1.5 backdrop-blur-md ${
              isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            {!walkMode && (
              <>
                <div className="flex items-center gap-1">
                  <span className="font-serif text-[10.5px] text-white/50">焦距</span>
                  {ZOOM_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onZoomPreset(opt.id)}
                      className={`rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                        zoomPreset === opt.id
                          ? 'bg-signal text-[#170f07] font-medium'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <span className="h-3.5 w-px bg-white/15" />
              </>
            )}
            <div className="flex items-center gap-1">
              <span className="font-serif text-[10.5px] text-white/50">底片</span>
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFilmFilter(opt.id)}
                  className={`rounded-full px-2 py-0.5 font-serif text-[11px] transition ${
                    filmFilter === opt.id
                      ? 'bg-signal/25 text-signal'
                      : 'text-white/72 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          className={`cinema-surface flex w-full max-w-[min(1080px,calc(100vw-24px))] flex-wrap items-center justify-between gap-2 rounded-3xl px-3 py-2 sm:flex-nowrap sm:rounded-full sm:px-3.5 2xl:max-w-[1120px] ${
            isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <button
            type="button"
            onClick={() => sceneSwitcherRef.current?.scrollBy({ left: -260, behavior: 'smooth' })}
            className="shrink-0 rounded-full px-1.5 py-1 font-serif text-[17px] leading-none text-signal/70 transition hover:bg-white/[0.08] hover:text-signal"
            aria-label="向左浏览奇境"
            title="向左浏览 12 境"
          >
            ‹
          </button>
          <div
            ref={sceneSwitcherRef}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scroll-smooth"
            aria-label={`${scenes.length} 座奇境切换栏`}
          >
            {scenes.map((item) => {
              const active = item.id === sceneId
              const hasStamp = stamps.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  data-scene-active={active ? 'true' : 'false'}
                  onClick={() => onSelectScene(item.id)}
                  className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 font-serif text-[11.5px] tracking-[0.03em] transition ${
                    active
                      ? 'bg-signal font-medium text-[#170f07] shadow-[0_6px_18px_-6px_rgba(242,194,139,0.8)]'
                      : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {hasStamp && (
                    <span
                      className={`cinema-gem h-1.5 w-1.5 ${
                        active ? 'bg-[#170f07]' : 'bg-signal shadow-[0_0_6px_rgba(242,194,139,0.9)]'
                      }`}
                    />
                  )}
                  <span>{item.short}</span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => sceneSwitcherRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
            className="shrink-0 rounded-full px-1.5 py-1 font-serif text-[17px] leading-none text-signal/70 transition hover:bg-white/[0.08] hover:text-signal"
            aria-label="向右浏览奇境"
            title="向右浏览 12 境"
          >
            ›
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleWalkMode}
              aria-pressed={walkMode}
              aria-label={`${walkMode ? '漫步场景' : '电影全景'} (快捷键 N 切换)`}
              title={`${walkMode ? '漫步场景' : '电影全景'} (快捷键 N 切换)`}
              className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 font-serif text-[12px] transition ${
                walkMode
                  ? 'border-emerald-300/70 bg-emerald-400/20 text-emerald-100 shadow-[0_0_16px_-4px_rgba(110,231,183,0.7)]'
                  : 'border-signal/50 bg-signal/14 text-signal hover:border-signal hover:bg-signal/24'
              }`}
            >
              <span>{walkMode ? '漫步场景' : '电影全景'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleFlightMode}
              aria-pressed={flightMode}
              aria-label={flightMode ? '降落 (F)' : '御风飞行 (F)'}
              title={flightMode ? '降落 (快捷键 F)' : '御风飞行 (快捷键 F 或漫步中双击 Space)'}
              className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 font-serif text-[12px] transition ${
                flightMode
                  ? 'border-sky-300/75 bg-sky-400/22 text-sky-100 shadow-[0_0_16px_-4px_rgba(125,211,252,0.78)]'
                  : 'border-white/16 bg-white/[0.05] text-white/85 hover:border-sky-300/55 hover:text-sky-200'
              }`}
            >
              <span>{flightMode ? '🪽 降落 (F)' : '🪽 御风飞行 (F)'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleViewfinder()}
              className={`rounded-full border px-3 py-1.5 font-serif text-[12px] transition ${
                viewfinder
                  ? 'border-signal/65 bg-signal/20 text-signal'
                  : 'border-white/15 bg-white/[0.05] text-white/82 hover:border-signal/45 hover:text-signal'
              }`}
            >
              {viewfinder ? '收起镜框' : '取景摄影'}
            </button>
            <button
              type="button"
              onClick={takePhoto}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-signal px-4 py-1.5 font-serif text-[12.5px] font-medium tracking-[0.06em] text-[#170f07] shadow-[0_8px_24px_-6px_rgba(242,194,139,0.78)] transition hover:brightness-105 active:scale-95"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 8.5h3.2l1.6-2h6.4l1.6 2H20a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V10A1.5 1.5 0 0 1 4 8.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="14" r="3.2" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <span>拍下纪念</span>
            </button>
          </div>
        </div>
      </div>
      )}

    </>
  )
}
