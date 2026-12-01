import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { setGlobalAudioMuted } from './audio/audioContext'
import { Soundscape } from './audio/soundscape'
import { voicePlayer } from './audio/voicePlayer'
import { CloudDiveOverlay, type CloudDiveMode } from './components/CloudDiveOverlay'
import { ErrorBoundary } from './components/ErrorBoundary'
import { TopNav } from './components/TopNav'
import {
  getAlbumCount,
  subscribeAlbum,
  type AlbumEntry,
  type DioramaSceneId,
} from './services/albumStorage'
import { countAlbumSave, countLensCapture, markVisitDay } from './services/journey'
import { DIORAMA_SCENES } from './worlds/scenes'
import {
  prefersReducedMotion,
  resetSettings,
  updateSettings,
  useSettings,
} from './services/settings'
import type { ModuleId, Phase } from './types/sensor'
import {
  isAdminHash,
  isLegacyDioramaHash,
  parseModuleFromHash,
  parseWorldFromHash,
  syncModuleHash,
  syncWorldHash,
} from './utils/hashRoute'
import { hasOpenModal } from './utils/modalStack'
import {
  getCityWhisper,
  loadStoryRelay,
  saveStoryRelay,
  type StoryRelayState,
} from './utils/storyRelay'

const PrologueExperience = lazy(() =>
  import('./components/PrologueExperience').then((m) => ({ default: m.PrologueExperience })),
)
const RadioExperience = lazy(() =>
  import('./components/RadioExperience').then((m) => ({ default: m.RadioExperience })),
)
const PostVisionStudio = lazy(() =>
  import('./components/PostVisionStudio').then((m) => ({ default: m.PostVisionStudio })),
)
const SignalReceiver = lazy(() =>
  import('./components/SignalReceiver').then((m) => ({ default: m.SignalReceiver })),
)
const DioramaExperience = lazy(() =>
  import('./components/DioramaExperience').then((m) => ({ default: m.DioramaExperience })),
)
const SettingsDrawer = lazy(() =>
  import('./components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer })),
)
const AdminConsole = lazy(() =>
  import('./components/AdminConsole').then((m) => ({ default: m.AdminConsole })),
)
const SensoryLensModal = lazy(() =>
  import('./components/SensoryLensModal').then((m) => ({ default: m.SensoryLensModal })),
)
const GlobalAlbumDrawer = lazy(() =>
  import('./components/GlobalAlbumDrawer').then((m) => ({ default: m.GlobalAlbumDrawer })),
)

interface PendingDiorama {
  sceneId: DioramaSceneId
  autoWalkMode: boolean
  nonce: number
  radioCode?: string | null
}

interface DiveState {
  active: boolean
  mode: CloudDiveMode
  sceneId: DioramaSceneId
  targetTitle: string
  targetSub: string
  radioCode?: string | null
}

function readInitialDiorama(): PendingDiorama | null {
  if (typeof window === 'undefined' || readSignalCode()) return null
  const worldId = parseWorldFromHash(window.location.hash)
  if (worldId) {
    return {
      sceneId: worldId,
      autoWalkMode: true,
      nonce: 1,
    }
  }
  return null
}

function ChannelLoading() {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center bg-[#070b14] px-6 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-signal/20 animate-[pulseRing_2.6s_ease-out_infinite]" />
        <span className="h-2.5 w-2.5 rounded-full bg-signal shadow-[0_0_20px_rgba(242,194,139,0.85)] animate-[blinkDot_1.8s_ease-in-out_infinite]" />
      </div>
      <div className="mt-5 font-mono text-[10px] tracking-[0.28em] text-signal/75">
        TUNING NEUTRINO CHANNEL
      </div>
      <div className="mt-2 font-serif text-[13px] font-normal tracking-[0.08em] text-white/65">
        正在接通传感频段…
      </div>
    </div>
  )
}

function readSignalCode() {
  if (typeof window === 'undefined') return null
  const raw = new URLSearchParams(window.location.search).get('signal')?.trim() ?? ''
  return /^[A-Za-z0-9]{2,24}$/.test(raw) ? raw.toUpperCase() : null
}

function removeSignalFromUrl() {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (!url.searchParams.has('signal')) return
  url.searchParams.delete('signal')
  window.history.replaceState({}, '', url)
}

export default function App() {
  const settings = useSettings()
  const [sound] = useState(() => new Soundscape())
  const [module, setModule] = useState<ModuleId>(() => {
    if (readSignalCode()) return 'radio'
    if (typeof window !== 'undefined') {
      return parseModuleFromHash(window.location.hash) ?? 'prologue'
    }
    return 'prologue'
  })
  const [navHistory, setNavHistory] = useState<ModuleId[]>([])
  const [prologuePhase, setProloguePhase] = useState<Phase>('ritual')
  const [prologueExitTick, setPrologueExitTick] = useState(0)
  const [muted, setMuted] = useState(false)
  const [signalCode, setSignalCode] = useState<string | null>(readSignalCode)
  const [radioFocusCode, setRadioFocusCode] = useState<string | null>(null)
  const [radioAutoOpen, setRadioAutoOpen] = useState(false)
  const [relay, setRelay] = useState<StoryRelayState>(() => loadStoryRelay())
  const [pendingPostEntry, setPendingPostEntry] = useState<AlbumEntry | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [lensOpen, setLensOpen] = useState(false)
  const [albumOpen, setAlbumOpen] = useState(
    () => typeof window !== 'undefined' && !readSignalCode() && isLegacyDioramaHash(window.location.hash),
  )
  const [albumCount, setAlbumCount] = useState(() => getAlbumCount())
  const [cinemaHidden, setCinemaHidden] = useState(false)
  const [pendingDiorama, setPendingDiorama] = useState<PendingDiorama | null>(readInitialDiorama)
  const [diveState, setDiveState] = useState<DiveState | null>(null)
  const [adminMode, setAdminMode] = useState(
    () => typeof window !== 'undefined' && isAdminHash(window.location.hash),
  )
  const [systemReducedMotion, setSystemReducedMotion] = useState(prefersReducedMotion)

  const toggleCinema = useCallback(() => {
    setCinemaHidden((prev) => !prev)
  }, [])

  const openSensoryLens = useCallback(() => {
    setLensOpen(true)
  }, [])

  const [diveReady, setDiveReady] = useState(false)

  const diveIntoWorld = useCallback(
    (sceneId: DioramaSceneId, title: string, mode: CloudDiveMode, radioCode?: string | null) => {
      const meta = DIORAMA_SCENES.find((s) => s.id === sceneId)
      setDiveReady(false)
      setDiveState({
        active: true,
        mode,
        sceneId,
        targetTitle: title,
        targetSub:
          mode === 'core'
            ? '6,371.4 KM · 落日六号地心耐压舱'
            : meta
              ? `${meta.region} · ${meta.city}`
              : '正在切入 3D 实景世界',
        radioCode,
      })
    },
    [],
  )

  const lastHashRef = useRef<string>(typeof window !== 'undefined' ? window.location.hash : '')

  const recordSyncedHash = useCallback(() => {
    if (typeof window !== 'undefined') {
      lastHashRef.current = window.location.hash
    }
  }, [])

  const exitWorld = useCallback(() => {
    setPendingDiorama(null)
    syncModuleHash('radio', true)
    recordSyncedHash()
  }, [recordSyncedHash])

  const openGlobalAlbum = useCallback(() => {
    setAlbumOpen(true)
  }, [])

  const handleDiveMidpoint = useCallback(() => {
    if (!diveState) return
    removeSignalFromUrl()
    setSignalCode(null)
    setRadioFocusCode(null)
    setRadioAutoOpen(false)
    setPendingDiorama({
      sceneId: diveState.sceneId,
      autoWalkMode: true,
      nonce: Date.now(),
      radioCode: diveState.radioCode ?? null,
    })
    if (module !== 'radio') {
      setNavHistory((history) => [...history, module].slice(-8))
    }
    setModule('radio')
    syncWorldHash(diveState.sceneId, false)
    recordSyncedHash()
  }, [diveState, module, recordSyncedHash])

  const handleDiveDone = useCallback(() => {
    setDiveState(null)
  }, [])

  const updateRelay = useCallback((patch: Partial<StoryRelayState>) => {
    setRelay((prev) => {
      const next: StoryRelayState = {
        ...prev,
        ...patch,
        cluesFound: patch.cluesFound
          ? [...new Set(patch.cluesFound)].slice(0, 8)
          : prev.cluesFound,
        relayedCities: patch.relayedCities
          ? [...new Set(patch.relayedCities)].slice(0, 24)
          : prev.relayedCities,
        memories: patch.memories ? patch.memories.slice(-6) : prev.memories,
      }
      saveStoryRelay(next)
      return next
    })
  }, [])

  const recordCityRelay = useCallback((city: string) => {
    const clean = city.trim()
    if (!clean) return
    setRelay((prev) => {
      const nextCities = prev.relayedCities.includes(clean)
        ? prev.relayedCities
        : [...prev.relayedCities, clean].slice(0, 24)
      const nextWhisper = getCityWhisper(clean)
      if (nextCities === prev.relayedCities && prev.lastCityWhisper === nextWhisper) return prev
      const next: StoryRelayState = {
        ...prev,
        relayedCities: nextCities,
        lastCityWhisper: nextWhisper,
      }
      saveStoryRelay(next)
      return next
    })
  }, [])

  useEffect(() => {
    markVisitDay()
    return subscribeAlbum(() => setAlbumCount(getAlbumCount()))
  }, [])

  useEffect(() => {
    sound.setActive(module === 'prologue' && !signalCode)
    voicePlayer.stop()
  }, [module, signalCode, sound])

  useEffect(() => {
    setGlobalAudioMuted(muted)
    voicePlayer.setMuted(muted)
  }, [muted])

  useEffect(() => {
    return () => {
      sound.dispose()
      voicePlayer.stop()
    }
  }, [sound])

  useEffect(() => {
    sound.setMasterVolume(settings.masterVolume)
    sound.setAmbienceVolume(settings.ambienceVolume)
    sound.setSfxVolume(settings.sfxVolume)
  }, [sound, settings.masterVolume, settings.ambienceVolume, settings.sfxVolume])

  useEffect(() => {
    if (!window.matchMedia) return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setSystemReducedMotion(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (signalCode || adminMode) return
    if (isLegacyDioramaHash(window.location.hash)) {
      syncModuleHash('radio', true)
      recordSyncedHash()
      return
    }
    if (parseWorldFromHash(window.location.hash)) return
    if (!parseModuleFromHash(window.location.hash)) {
      syncModuleHash(module, true)
      recordSyncedHash()
    }
  }, [signalCode, module, adminMode, recordSyncedHash])

  useEffect(() => {
    if (signalCode) return
    const onHashOrPop = () => {
      const currentHash = window.location.hash
      if (currentHash === lastHashRef.current) return
      lastHashRef.current = currentHash
      if (isAdminHash(currentHash)) {
        setAdminMode(true)
        return
      }
      if (adminMode) setAdminMode(false)
      if (isLegacyDioramaHash(currentHash)) {
        setRadioFocusCode(null)
        setRadioAutoOpen(false)
        setPendingDiorama(null)
        setAlbumOpen(true)
        setModule('radio')
        syncModuleHash('radio', true)
        recordSyncedHash()
        return
      }
      const worldId = parseWorldFromHash(currentHash)
      if (worldId) {
        setRadioFocusCode(null)
        setRadioAutoOpen(false)
        setPendingDiorama({
          sceneId: worldId,
          autoWalkMode: true,
          nonce: Date.now(),
        })
        setModule('radio')
        return
      }
      const parsed = parseModuleFromHash(currentHash)
      if (parsed) {
        if (pendingDiorama) setPendingDiorama(null)
        if (parsed !== module) {
          setRadioFocusCode(null)
          setRadioAutoOpen(false)
          setNavHistory((prev) => (prev[prev.length - 1] === parsed ? prev.slice(0, -1) : prev))
          setModule(parsed)
        }
      }
    }
    window.addEventListener('hashchange', onHashOrPop)
    window.addEventListener('popstate', onHashOrPop)
    return () => {
      window.removeEventListener('hashchange', onHashOrPop)
      window.removeEventListener('popstate', onHashOrPop)
    }
  }, [module, signalCode, adminMode, pendingDiorama, recordSyncedHash])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyH' || event.metaKey || event.ctrlKey || event.altKey) return
      if (settingsOpen || adminMode || lensOpen || albumOpen || Boolean(signalCode) || hasOpenModal()) return
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
      }
      event.preventDefault()
      setCinemaHidden((prev) => !prev)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [adminMode, albumOpen, lensOpen, settingsOpen, signalCode])

  const calmMotion = settings.reducedMotion || systemReducedMotion

  const clearSignal = () => {
    removeSignalFromUrl()
    setSignalCode(null)
  }

  const navigate = (next: ModuleId) => {
    clearSignal()
    setRadioFocusCode(null)
    setRadioAutoOpen(false)
    setPendingDiorama(null)
    if (next !== module) {
      setNavHistory((prev) => [...prev, module].slice(-8))
    }
    setModule(next)
    syncModuleHash(next, false)
    recordSyncedHash()
  }

  const goHome = () => {
    clearSignal()
    setRadioFocusCode(null)
    setRadioAutoOpen(false)
    setPendingDiorama(null)
    setNavHistory([])
    setModule('prologue')
    syncModuleHash('prologue', false)
    recordSyncedHash()
    setPrologueExitTick((tick) => tick + 1)
  }

  const goBack = () => {
    if (signalCode) {
      clearSignal()
      return
    }
    if (pendingDiorama) {
      exitWorld()
      return
    }
    if (module !== 'prologue') {
      if (navHistory.length > 0) {
        const previous = navHistory[navHistory.length - 1]
        setNavHistory((prev) => prev.slice(0, -1))
        setRadioFocusCode(null)
        setRadioAutoOpen(false)
        setModule(previous)
        syncModuleHash(previous, true)
        recordSyncedHash()
      } else {
        setRadioFocusCode(null)
        setRadioAutoOpen(false)
        setModule('prologue')
        syncModuleHash('prologue', true)
        recordSyncedHash()
      }
      return
    }
    if (prologuePhase !== 'ritual') {
      setPrologueExitTick((tick) => tick + 1)
    }
  }

  const enterRadio = (code?: string, autoOpen = false) => {
    clearSignal()
    setRadioFocusCode(code ?? null)
    setRadioAutoOpen(Boolean(code && autoOpen))
    setPendingDiorama(null)
    if (module !== 'radio') {
      setNavHistory((prev) => [...prev, module].slice(-8))
    }
    setModule('radio')
    syncModuleHash('radio', false)
    recordSyncedHash()
  }

  const enterPost = () => {
    clearSignal()
    setPendingDiorama(null)
    if (module !== 'post') {
      setNavHistory((prev) => [...prev, module].slice(-8))
    }
    setModule('post')
    syncModuleHash('post', false)
    recordSyncedHash()
  }

  const toggleSound = async () => {
    const next = !muted
    if (!next) {
      try {
        await sound.unlock()
        await voicePlayer.unlock()
      } catch {
        /* browser may keep audio suspended until a later gesture */
      }
    }
    sound.setMuted(next)
    voicePlayer.setMuted(next)
    setMuted(next)
  }

  const openAdmin = () => {
    clearSignal()
    setPendingDiorama(null)
    setSettingsOpen(false)
    setAdminMode(true)
    try {
      window.history.pushState({}, '', `${window.location.pathname}${window.location.search}#/admin`)
      recordSyncedHash()
    } catch {
      /* ignore */
    }
  }

  const exitAdmin = () => {
    syncModuleHash(module, true)
    recordSyncedHash()
    setAdminMode(false)
  }

  if (adminMode) {
    return (
      <div
        className="relative h-dvh w-full overflow-hidden bg-[#070b14] text-[#eef1f8]"
        data-motion={calmMotion ? 'calm' : 'full'}
        data-flash-safe={settings.flashSafe || calmMotion ? 'on' : 'off'}
      >
        <Suspense fallback={<ChannelLoading />}>
          <ErrorBoundary key={signalCode ? `signal:${signalCode}` : `${module}:${pendingDiorama?.nonce ?? 'root'}`}>
            <AdminConsole onExit={exitAdmin} />
          </ErrorBoundary>
        </Suspense>
        <div className="grain-overlay" aria-hidden="true" />
      </div>
    )
  }

  return (
    <div
      className="relative h-dvh w-full overflow-hidden bg-[#070b14] text-[#eef1f8]"
      data-motion={calmMotion ? 'calm' : 'full'}
      data-flash-safe={settings.flashSafe || calmMotion ? 'on' : 'off'}
    >
      <Suspense fallback={<ChannelLoading />}>
        <ErrorBoundary key={signalCode ? `signal:${signalCode}` : `${module}:${pendingDiorama?.nonce ?? 'root'}`}>
          {signalCode ? (
          <SignalReceiver
            key={signalCode}
            code={signalCode}
            muted={muted}
            onEnterRadio={enterRadio}
            onEnterPost={enterPost}
            onRecordCity={recordCityRelay}
          />
        ) : (
          <>
            {module === 'prologue' && (
              <PrologueExperience
                sound={sound}
                active
                onNavigate={navigate}
                onOpenKeepsake={openGlobalAlbum}
                onDiveWorld={diveIntoWorld}
                onSendToPost={(entry) => {
                  setPendingPostEntry(entry)
                  navigate('post')
                }}
                relay={relay}
                onRelayUpdate={updateRelay}
                onPhaseChange={setProloguePhase}
                onListenEcho={(code) => enterRadio(code, true)}
                flashSafe={settings.flashSafe}
                onToggleFlashSafe={() =>
                  updateSettings({ flashSafe: !settings.flashSafe, flashNoticeSeen: true })
                }
                exitSignal={prologueExitTick}
                cinemaHidden={cinemaHidden}
                onToggleCinemaHidden={toggleCinema}
                onOpenSensoryLens={openSensoryLens}
              />
            )}
            {module === 'radio' && !pendingDiorama && (
              <RadioExperience
                muted={muted}
                focusCode={radioFocusCode}
                autoOpenFocus={radioAutoOpen}
                relay={relay}
                onRecordCity={recordCityRelay}
                onBack={goBack}
                onCompose={() => navigate('post')}
                onDiveWorld={diveIntoWorld}
                onOpenAlbum={openGlobalAlbum}
                onOpenSensoryLens={openSensoryLens}
              />
            )}
            {module === 'radio' && pendingDiorama && (
              <DioramaExperience
                key={pendingDiorama.nonce}
                muted={muted}
                flashSafe={settings.flashSafe || calmMotion}
                relay={relay}
                sound={sound}
                initialSceneId={pendingDiorama.sceneId}
                autoWalkMode={pendingDiorama.autoWalkMode}
                diveNonce={pendingDiorama.nonce}
                cinemaHidden={cinemaHidden}
                onToggleCinemaHidden={toggleCinema}
                onRecordCity={recordCityRelay}
                onSendToPost={(entry) => {
                  setPendingPostEntry(entry)
                  navigate('post')
                }}
                onOpenAlbum={openGlobalAlbum}
                onSceneReady={() => setDiveReady(true)}
                onSceneChange={(nextId) => {
                  const nextMeta = DIORAMA_SCENES.find((s) => s.id === nextId)
                  setPendingDiorama((prev) =>
                    prev
                      ? { ...prev, sceneId: nextId, radioCode: nextMeta?.radio?.code ?? null }
                      : prev,
                  )
                  syncWorldHash(nextId, false)
                  recordSyncedHash()
                }}
                immersive
                radioCode={pendingDiorama.radioCode ?? null}
                worldTitle={pendingDiorama.sceneId === 'core' ? '地心深处 · 落日六号' : undefined}
                onExitWorld={exitWorld}
              />
            )}
            {module === 'post' && (
              <PostVisionStudio
                muted={muted}
                relay={relay}
                initialAlbumEntry={pendingPostEntry}
                onConsumeInitialEntry={() => setPendingPostEntry(null)}
                onRelayCity={recordCityRelay}
                onBack={goBack}
                onOpenRadio={(code) => enterRadio(code, true)}
              />
            )}
          </>
        )}
        </ErrorBoundary>
      </Suspense>

      <TopNav
        module={module}
        onModuleChange={navigate}
        muted={muted}
        onToggleSound={toggleSound}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenSensoryLens={openSensoryLens}
        onOpenAlbum={openGlobalAlbum}
        albumCount={albumCount}
        hidden={cinemaHidden || (module === 'radio' && Boolean(pendingDiorama))}
        canGoBack={Boolean(signalCode) || module !== 'prologue' || prologuePhase !== 'ritual'}
        onBack={goBack}
        onGoHome={goHome}
      />

      {cinemaHidden && !settingsOpen && !albumOpen && !lensOpen && !adminMode && !signalCode && (
        <button
          type="button"
          onClick={toggleCinema}
          className="fixed right-4 top-4 z-[98] flex items-center gap-2 rounded-full border border-signal/25 bg-[#060a14]/60 px-3.5 py-1.5 font-serif text-[12px] tracking-[0.08em] text-[#fff6ea]/82 backdrop-blur-2xl transition hover:border-signal/60 hover:bg-[#060a14]/82 hover:text-[#fff9f0] sm:right-6 sm:top-5"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-signal/90" aria-hidden="true" />
          <span>按 H 恢复界面</span>
        </button>
      )}

      {diveState?.active && (
        <CloudDiveOverlay
          key={`${diveState.mode}-${diveState.sceneId}-${diveState.targetTitle}`}
          active={diveState.active}
          mode={diveState.mode}
          targetTitle={diveState.targetTitle}
          targetSub={diveState.targetSub}
          ready={diveReady}
          onMidpoint={handleDiveMidpoint}
          onDone={handleDiveDone}
        />
      )}

      {lensOpen && (
        <Suspense fallback={null}>
          <SensoryLensModal
            open={lensOpen}
            onClose={() => setLensOpen(false)}
            onSavedToAlbum={() => {
              countAlbumSave()
              countLensCapture()
            }}
            onOpenAlbum={() => {
              setLensOpen(false)
              setAlbumOpen(true)
            }}
            onSendToPost={(entry) => {
              countLensCapture()
              setLensOpen(false)
              setPendingPostEntry(entry)
              navigate('post')
            }}
          />
        </Suspense>
      )}

      {albumOpen && (
        <Suspense fallback={null}>
          <GlobalAlbumDrawer
            open={albumOpen}
            relay={relay}
            onClose={() => setAlbumOpen(false)}
            onDiveWorld={diveIntoWorld}
            onSendToPost={(entry) => {
              setPendingPostEntry(entry)
              navigate('post')
            }}
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer
            open={settingsOpen}
            settings={settings}
            relay={relay}
            systemReducedMotion={systemReducedMotion}
            onChange={updateSettings}
            onReset={resetSettings}
            onClose={() => setSettingsOpen(false)}
            onOpenAdmin={openAdmin}
          />
        </Suspense>
      )}
      <div className="grain-overlay" aria-hidden="true" />
    </div>
  )
}