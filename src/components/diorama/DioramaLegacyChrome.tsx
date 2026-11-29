import type { DioramaMood, DioramaProgressSnapshot, DioramaSceneMeta } from '../../scenes/diorama/types'
import type { StoryRelayState } from '../../utils/storyRelay'
import { MOOD_OPTIONS } from './dioramaOptions'

interface DioramaLegacyChromeProps {
  immersive: boolean
  isCinemaHidden: boolean
  activeMeta: DioramaSceneMeta
  sceneCount: number
  relay: StoryRelayState
  onGoPrologue?: () => void
  guideOpen: boolean
  onGuideOpenChange: (open: boolean) => void
  stampUnlocked: boolean
  progress: DioramaProgressSnapshot
  onReplayFinale: () => void
  onAwakenAll: () => void
  onGuideNextGoal: () => void
  onTriggerEncounter: (id: string) => void
  mood: DioramaMood
  onMoodChange: (mood: DioramaMood) => void
  autoOrbit: boolean
  onToggleAutoOrbit: () => void
  onResetView: () => void
  soundOn: boolean
  onToggleSound: () => void
  micUnavailable: boolean
  breathOn: boolean
  breathLevel: number
  onToggleBreath: () => void
  manualWindHeld: boolean
  onStartManualWind: () => void
  onStopManualWind: () => void
  harpOpen: boolean
  onToggleHarp: () => void
  onToggleCinema: () => void
  albumCount: number
  stampsCount: number
  onOpenAlbum: () => void
}

export function DioramaLegacyChrome({
  immersive,
  isCinemaHidden,
  activeMeta,
  sceneCount,
  relay,
  onGoPrologue,
  guideOpen,
  onGuideOpenChange,
  stampUnlocked,
  progress,
  onReplayFinale,
  onAwakenAll,
  onGuideNextGoal,
  onTriggerEncounter,
  mood,
  onMoodChange,
  autoOrbit,
  onToggleAutoOrbit,
  onResetView,
  soundOn,
  onToggleSound,
  micUnavailable,
  breathOn,
  breathLevel,
  onToggleBreath,
  manualWindHeld,
  onStartManualWind,
  onStopManualWind,
  harpOpen,
  onToggleHarp,
  onToggleCinema,
  albumCount,
  stampsCount,
  onOpenAlbum,
}: DioramaLegacyChromeProps) {
  return (
    <>
      {/* 左上角无框编辑部浮层 + 可收起奇境唤醒面板 */}
      {!immersive && (
      <aside
        className={`pointer-events-none fixed left-4 top-[112px] z-20 max-w-[320px] transition-opacity duration-500 sm:left-6 sm:top-[78px] sm:max-w-[335px] ${
          isCinemaHidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="hud-ink flex flex-col gap-0.5 sm:gap-1">
          <div className="flex items-center gap-2">
            <span className="cinema-gem h-2 w-2 bg-signal shadow-[0_0_12px_rgba(242,194,139,0.9)]" />
            <span className="font-mono text-[10px] tracking-[0.16em] text-signal/90 sm:text-[10.5px]">
              风信奇境馆 · {sceneCount} 座可漫步的 3D 世界 · {activeMeta.region}
            </span>
          </div>
          <h1 className="font-serif text-[18px] font-normal tracking-[0.06em] text-[#fff8ee] sm:text-[23px]">
            {activeMeta.title}
          </h1>
          <p className="hidden font-serif text-[11.5px] leading-[1.6] text-white/75 sm:block">
            {activeMeta.tempDusk} · {activeMeta.interactHint}
          </p>
        </div>

        {/* 折叠状态：单行小胶囊不遮挡场景；展开状态：完整 3 步指引与收起按钮 */}
        {!guideOpen ? (
          <div
            className={`mt-2 flex flex-wrap items-center gap-1.5 ${
              isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <button
              type="button"
              onClick={() => onGuideOpenChange(true)}
              className="cinema-surface-soft flex items-center gap-1.5 rounded-full px-3 py-1 font-serif text-[11px] text-signal transition hover:border-signal/60"
            >
              <span className="cinema-gem h-1.5 w-1.5 bg-signal" />
              <span>
                {stampUnlocked
                  ? `${activeMeta.stampTitle} · 已点亮`
                  : `奇遇指引 · ${progress.discovered}/${progress.total}`}
              </span>
              <span className="text-white/50">▾</span>
            </button>
            {progress.awakened ? (
              <button
                type="button"
                onClick={onReplayFinale}
                className="cinema-surface-soft rounded-full border-signal/45 px-2.5 py-1 font-serif text-[11px] text-[#fff8ee] transition hover:border-signal hover:text-signal"
              >
                再现奇观
              </button>
            ) : (
              <button
                type="button"
                onClick={onAwakenAll}
                className="cinema-surface-soft rounded-full border-signal/45 px-2.5 py-1 font-serif text-[11px] text-signal transition hover:border-signal hover:bg-signal/16"
              >
                ✨ 唤醒奇观
              </button>
            )}
          </div>
        ) : (
          <div
            className={`cinema-surface-soft mt-2.5 rounded-2xl px-3.5 py-2.5 ${
              isCinemaHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-[11.5px] tracking-[0.06em] text-signal">
                  奇遇探索 · {progress.discovered}/{progress.total}
                </span>
                {stampUnlocked && (
                  <span className="rounded-full bg-signal/20 px-2 py-0.5 font-serif text-[10px] text-signal">
                    {activeMeta.stampTitle}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {progress.awakened ? (
                  <button
                    type="button"
                    onClick={onReplayFinale}
                    className="rounded-full border border-signal/55 bg-signal/16 px-2.5 py-0.5 font-serif text-[10.5px] text-signal transition hover:bg-signal/26"
                  >
                    再现奇观
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onAwakenAll}
                      className="rounded-full border border-signal/50 bg-signal/15 px-2.5 py-0.5 font-serif text-[10.5px] text-signal transition hover:bg-signal/25"
                    >
                      ✨ 唤醒奇观
                    </button>
                    <button
                      type="button"
                      onClick={onGuideNextGoal}
                      className="rounded-full border border-white/16 bg-white/[0.04] px-2.5 py-0.5 font-serif text-[10.5px] text-white/80 transition hover:border-signal/55 hover:text-signal"
                    >
                      寻光指引
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onGuideOpenChange(false)}
                  aria-label="收起指引"
                  title="收起指引"
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-[11px] text-white/65 transition hover:border-signal/50 hover:text-signal"
                >
                  ×
                </button>
              </div>
            </div>

            <ul className="mt-2 space-y-1.5">
              {progress.encounters.map((goal, idx) => (
                <li key={goal.id}>
                  <button
                    type="button"
                    onClick={() => onTriggerEncounter(goal.id)}
                    title={`一键触发：${goal.hint}`}
                    className={`group flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11.5px] transition ${
                      goal.done
                        ? 'border-signal/30 bg-signal/[0.08] text-white/70 hover:border-signal/60'
                        : 'border-white/10 bg-white/[0.04] text-white/90 hover:border-signal/55 hover:bg-signal/[0.12]'
                    }`}
                  >
                    <span className="font-mono text-[10px] tracking-[0.06em] text-signal/90">
                      0{idx + 1}
                    </span>
                    <span
                      className={`cinema-gem h-1.5 w-1.5 shrink-0 transition ${
                        goal.done
                          ? 'bg-signal shadow-[0_0_8px_rgba(242,194,139,0.9)]'
                          : 'border border-white/40 bg-transparent group-hover:border-signal'
                      }`}
                    />
                    <span
                      className={`min-w-0 flex-1 truncate font-serif transition ${
                        goal.done ? 'text-white/62' : 'text-white/92'
                      }`}
                    >
                      {goal.title}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 font-serif text-[9.5px] transition ${
                        goal.done
                          ? 'bg-signal/18 text-signal/90'
                          : 'bg-white/[0.06] text-white/60 group-hover:bg-signal/22 group-hover:text-signal'
                      }`}
                    >
                      {goal.done ? '重放' : '触发 ↗'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-2 border-t border-white/10 pt-2">
              <p className="font-serif text-[11px] leading-[1.6] text-white/62">
                {relay.promise
                  ? `带着草原约定「${relay.promise}」，漫步 ${sceneCount} 座 3D 世界收集印记与奇观。`
                  : '轻点 3D 地标，或切换电影全景。'}
              </p>
              {!relay.completedPrologue && onGoPrologue && (
                <button
                  type="button"
                  onClick={onGoPrologue}
                  className="mt-1 font-serif text-[10.5px] text-signal/90 underline decoration-signal/40 underline-offset-4 transition hover:text-signal"
                >
                  返回序章 · 地球的一天 →
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
      )}

      {/* 右上角控制栏：三态天光 / 缓转 / 声乐 / 吹气生风 / 奇境乐台 / 纯享 / 纪念册 */}
      {!immersive && (
      <div
        className={`fixed right-3 top-[60px] z-20 flex max-w-[calc(100vw-24px)] flex-wrap items-center justify-end gap-1.5 transition-opacity duration-500 sm:right-6 sm:top-[78px] sm:max-w-[680px] ${
          isCinemaHidden ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
        }`}
      >
        <div className="cinema-surface-soft flex items-center rounded-full p-0.5">
          {MOOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onMoodChange(opt.id)}
              className={`rounded-full px-2.5 py-1 font-serif text-[11px] transition ${
                mood === opt.id
                  ? 'bg-signal font-medium text-[#170f07] shadow-[0_0_10px_rgba(242,194,139,0.5)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onToggleAutoOrbit()}
          aria-pressed={autoOrbit}
          className={`cinema-surface-soft rounded-full px-2.5 py-1.5 font-serif text-[11px] transition ${
            autoOrbit ? 'border-signal/50 text-signal' : 'text-white/72 hover:text-white'
          }`}
        >
          {autoOrbit ? '缓转开' : '缓转关'}
        </button>

        <button
          type="button"
          onClick={onResetView}
          className="cinema-surface-soft hidden rounded-full px-2.5 py-1.5 font-serif text-[11px] text-white/78 transition hover:border-signal/55 hover:text-signal sm:block"
        >
          复位
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className="cinema-surface-soft rounded-full px-2.5 py-1.5 font-serif text-[11px] text-white/78 transition hover:border-signal/55 hover:text-signal"
        >
          {soundOn ? '♪ 声乐开' : '声乐关'}
        </button>

        {/* 🎤 吹气生风（真实麦克风检测；不可用时无缝提供按住起风） */}
        {!micUnavailable ? (
          <button
            type="button"
            onClick={() => onToggleBreath()}
            aria-pressed={breathOn}
            title="开启麦克风吹气生风，轻吹唤起奇境流风与波纹"
            className={`cinema-surface-soft relative flex items-center gap-1.5 overflow-hidden rounded-full px-2.5 py-1.5 font-serif text-[11px] transition ${
              breathOn
                ? 'border-amber-200/75 bg-amber-300/18 text-[#fff8ee] shadow-[0_0_16px_-3px_rgba(242,194,139,0.75)]'
                : 'text-white/80 hover:border-signal/55 hover:text-signal'
            }`}
          >
            <span>🎤 吹气生风</span>
            {breathOn && (
              <span
                aria-hidden="true"
                className="flex h-2.5 items-end gap-0.5"
              >
                <span
                  className="w-0.5 rounded-full bg-signal transition-all duration-75"
                  style={{ height: `${Math.max(3, Math.round(breathLevel * 10))}px` }}
                />
                <span
                  className="w-0.5 rounded-full bg-amber-200 transition-all duration-75"
                  style={{ height: `${Math.max(4, Math.round((0.3 + breathLevel * 0.7) * 10))}px` }}
                />
                <span
                  className="w-0.5 rounded-full bg-signal transition-all duration-75"
                  style={{ height: `${Math.max(3, Math.round(breathLevel * 8))}px` }}
                />
              </span>
            )}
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
            title="按住即可持续唤起奇境微风与波纹"
            className={`cinema-surface-soft flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-serif text-[11px] transition select-none ${
              manualWindHeld
                ? 'border-amber-200/80 bg-amber-300/22 text-[#fff8ee] shadow-[0_0_18px_-3px_rgba(242,194,139,0.85)]'
                : 'border-signal/40 text-signal hover:border-signal'
            }`}
          >
            <span>🌬 按住起风</span>
            {manualWindHeld && (
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-signal" />
            )}
          </button>
        )}

        {/* 🎹 奇境乐台（全局 15 键风铃琴 + 3D 音符奇观） */}
        <button
          type="button"
          onClick={() => onToggleHarp()}
          aria-pressed={harpOpen}
          title={`展开 15 键奇境乐台，在 ${sceneCount} 座 3D 世界奏响星尘光柱`}
          className={`cinema-surface-soft rounded-full px-2.5 py-1.5 font-serif text-[11px] transition ${
            harpOpen
              ? 'border-signal/70 bg-signal/22 text-signal shadow-[0_0_16px_-4px_rgba(242,194,139,0.65)]'
              : 'text-white/80 hover:border-signal/55 hover:text-signal'
          }`}
        >
          🎹 奇境乐台
        </button>

        {/* 👁 纯享模式 (H) */}
        <button
          type="button"
          onClick={onToggleCinema}
          aria-pressed={isCinemaHidden}
          title="切换纯享观影模式（快捷键 H）"
          className="cinema-surface-soft rounded-full px-2.5 py-1.5 font-serif text-[11px] text-white/78 transition hover:border-signal/55 hover:text-signal"
        >
          👁 纯享 (H)
        </button>

        <button
          type="button"
          onClick={() => onOpenAlbum()}
          className="flex items-center gap-1.5 rounded-full border border-signal/50 bg-signal/16 px-3 py-1.5 font-serif text-[11.5px] text-[#fff8ee] backdrop-blur-md transition hover:bg-signal/25"
        >
          <span>纪念册</span>
          <span className="rounded-full bg-signal px-1.5 py-0.2 font-mono text-[10px] font-medium text-[#170f07]">
            {albumCount}
          </span>
          <span className="font-mono text-[10px] text-signal/90">
            ◆{stampsCount}/{sceneCount}
          </span>
        </button>
      </div>
      )}
    </>
  )
}
