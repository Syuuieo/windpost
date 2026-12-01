import { useState } from 'react'
import type { DioramaMood } from '../../scenes/diorama/types'
import { IconPause, IconPlay } from '../icons/UiIcons'
import { MOOD_OPTIONS } from './dioramaOptions'

interface DioramaDockProps {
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
  handleToggleWalkMode: () => void
  handleToggleFlightMode: () => void
  takePhoto: () => void
  onMoodChange: (mood: DioramaMood) => void
  onTimeChange: (hour: number) => void
  onCycleWeather: () => void
  onToggleRiding: () => void
  onToggleFlowPaused: () => void
}

export function DioramaDock({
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
  handleToggleWalkMode,
  handleToggleFlightMode,
  takePhoto,
  onMoodChange,
  onTimeChange,
  onCycleWeather,
  onToggleRiding,
  onToggleFlowPaused,
}: DioramaDockProps) {
  const [mobileTimeOpen, setMobileTimeOpen] = useState(false)
  if (pendingShot || albumOpen) return null

  const formattedHour = `${String(Math.floor(timeHour)).padStart(2, '0')}:${String(Math.round((timeHour % 1) * 60) % 60).padStart(2, '0')}`

  return (
    <div
      className={`pointer-events-none fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 transition-opacity duration-500 ${
        isCinemaHidden ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {mobileTimeOpen && (
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/16 bg-[#060a14]/88 px-3.5 py-2 shadow-xl backdrop-blur-2xl sm:hidden">
          <input
            type="range"
            min={5}
            max={23.5}
            step={0.1}
            value={timeHour}
            aria-label="移动端 24 小时太阳时刻"
            onChange={(e) => {
              onTimeChange(Number(e.target.value))
            }}
            className="h-1.5 w-32 cursor-pointer accent-[#f2c28b]"
          />
          <span className="w-9 font-mono text-[10.5px] text-white/75">{formattedHour}</span>
          <button
            type="button"
            aria-pressed={flowPaused}
            onClick={() => onToggleFlowPaused()}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-serif text-[11px] ${
              flowPaused ? 'bg-sky-400/20 text-sky-200' : 'text-white/75'
            }`}
          >
            {flowPaused ? <IconPlay className="h-3 w-3" /> : <IconPause className="h-3 w-3" />}
            <span>{flowPaused ? '继续' : '定格'}</span>
          </button>
        </div>
      )}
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
              aria-label={option.label}
              title={option.label}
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

        <button
          type="button"
          onClick={() => setMobileTimeOpen((prev) => !prev)}
          aria-expanded={mobileTimeOpen}
          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px] transition sm:hidden ${
            mobileTimeOpen ? 'bg-signal/22 text-signal' : 'text-white/72 hover:text-white'
          }`}
        >
          {formattedHour}
        </button>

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
          onClick={() => onCycleWeather()}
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
          className={`hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-serif text-[11px] transition sm:inline-flex ${
            flowPaused ? 'bg-sky-400/20 text-sky-200' : 'text-white/75 hover:text-sky-200'
          }`}
        >
          {flowPaused ? <IconPlay className="h-3 w-3" /> : <IconPause className="h-3 w-3" />}
          <span>{flowPaused ? '继续' : '定格'}</span>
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
}
