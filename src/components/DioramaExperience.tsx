import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AmbientMixer } from '../audio/ambientMixer'
import { BreathDetector } from '../audio/breathDetector'
import { getSharedAudioContext, getSharedAudioOutput, resumeSharedAudio } from '../audio/audioContext'
import type { Soundscape } from '../audio/soundscape'
import {
  DIORAMA_SCENES,
  DioramaWorld,
  buildEncounterSnapshot,
  type DioramaCameraMode,
  type DioramaFilter,
  type DioramaInteractEvent,
  type DioramaMood,
  type DioramaProgressSnapshot,
  type DioramaWeather,
  type DioramaZoomPreset,
} from '../scenes/DioramaWorld'
import { CURATED_DIORAMA_SCENES } from '../scenes/diorama/types'
import {
  deleteAlbumEntry,
  loadAlbum,
  loadAlbumAsync,
  loadDioramaStamps,
  markDioramaStamp,
  saveAlbumEntry,
  subscribeAlbum,
  updateAlbumNote,
  type AlbumEntry,
  type DioramaSceneId,
} from '../services/albumStorage'
import { exportAlbumCardPng } from '../utils/albumExport'
import { isCoarsePointer, useSettings } from '../services/settings'
import { SpatialSceneAudio } from '../audio/spatialSceneAudio'
import { getRadioSignal } from '../services/visionApi'
import { sceneManifest } from '../worlds/manifest'
import type { EchoTokenPayload } from '../scenes/diorama/echoTokens'
import type { StoryRelayState } from '../utils/storyRelay'
import type { ChimeTimbre } from './prologue/WindChimeHarp'
import { DioramaAlbumOverlay, DioramaPhotoComposer, type DioramaAlbumCategory } from './diorama/DioramaAlbumOverlays'
import { DioramaCameraOverlay } from './diorama/DioramaCameraOverlay'
import { DioramaContextFallback } from './diorama/DioramaContextFallback'
import { DioramaDock } from './diorama/DioramaDock'
import { EchoTokenBubble } from './diorama/EchoTokenBubble'
import { DioramaFloatingHarp } from './diorama/DioramaFloatingHarp'
import { DioramaImmersiveChrome } from './diorama/DioramaImmersiveChrome'
import { DioramaSceneHud } from './diorama/DioramaSceneHud'
import { DioramaLegacyChrome } from './diorama/DioramaLegacyChrome'

interface DioramaExperienceProps {
  muted: boolean
  flashSafe?: boolean
  relay: StoryRelayState
  onRecordCity?: (city: string) => void
  onSendToPost?: (entry: AlbumEntry) => void
  onGoPrologue?: () => void
  sound?: Soundscape
  initialSceneId?: DioramaSceneId | null
  autoWalkMode?: boolean
  diveNonce?: number
  cinemaHidden?: boolean
  onToggleCinemaHidden?: () => void
  immersive?: boolean
  radioCode?: string | null
  worldTitle?: string
  albumPreview?: boolean
  initialAlbumOpen?: boolean
  onExitWorld?: () => void
}

function defaultHourForScene(sceneId: DioramaSceneId) {
  return DIORAMA_SCENES.find((scene) => scene.id === sceneId)?.defaultHour ?? (sceneId === 'core' ? 21.5 : 18.1)
}

function moodForHour(hour: number): DioramaMood {
  return hour < 9.5 ? 'dawn' : hour >= 19.6 ? 'night' : 'dusk'
}

export function DioramaExperience({
  muted,
  flashSafe = false,
  relay,
  onRecordCity,
  onSendToPost,
  onGoPrologue,
  sound,
  initialSceneId = null,
  diveNonce,
  cinemaHidden,
  onToggleCinemaHidden,
  immersive = false,
  radioCode = null,
  worldTitle,
  albumPreview = false,
  initialAlbumOpen = false,
  onExitWorld,
}: DioramaExperienceProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneSwitcherRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<DioramaWorld | null>(null)
  const spatialAudioRef = useRef<SpatialSceneAudio | null>(null)
  const [mixer] = useState(() => new AmbientMixer())
  const settings = useSettings()
  const quality = settings.quality

  const [sceneId, setSceneId] = useState<DioramaSceneId>(() => initialSceneId ?? 'agra')
  const [mood, setMood] = useState<DioramaMood>(() => moodForHour(defaultHourForScene(initialSceneId ?? 'agra')))
  const [timeHour, setTimeHour] = useState(() => defaultHourForScene(initialSceneId ?? 'agra'))
  const [weather, setWeather] = useState<DioramaWeather>('clear')
  const [riding, setRiding] = useState(false)
  const [rideAvailable, setRideAvailable] = useState(false)
  const [vantageLabel, setVantageLabel] = useState<string | null>(null)
  const [autoOrbit, setAutoOrbit] = useState(true)
  const [walkMode, setWalkMode] = useState(true)
  const [flightMode, setFlightMode] = useState(false)
  const [worldMenuOpen, setWorldMenuOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [harpOpen, setHarpOpen] = useState(false)
  const [breathOn, setBreathOn] = useState(false)
  const [breathLevel, setBreathLevel] = useState(0)
  const [micUnavailable, setMicUnavailable] = useState(false)
  const [manualWindHeld, setManualWindHeld] = useState(false)
  const [localCinemaHidden, setLocalCinemaHidden] = useState(false)
  const [handledDiveNonce, setHandledDiveNonce] = useState(diveNonce ?? 0)
  const [soundOn, setSoundOn] = useState(!albumPreview)
  const [viewfinder, setViewfinder] = useState(false)
  const [zoomPreset, setZoomPreset] = useState<DioramaZoomPreset>('standard')
  const [filmFilter, setFilmFilter] = useState<DioramaFilter>('none')
  const [shutterFlash, setShutterFlash] = useState(false)
  const [contextLost, setContextLost] = useState(false)
  const [echoLayer, setEchoLayer] = useState<{ sceneId: DioramaSceneId | null; tokens: EchoTokenPayload[] }>({
    sceneId: null,
    tokens: [],
  })
  const [echoBubble, setEchoBubble] = useState<EchoTokenPayload | null>(null)
  const [interactCount, setInteractCount] = useState(0)
  const [progress, setProgress] = useState<DioramaProgressSnapshot>(() =>
    buildEncounterSnapshot(initialSceneId ?? 'agra', new Set()),
  )
  const [flowPaused, setFlowPaused] = useState(false)
  const [guideOpen, setGuideOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true,
  )
  const [coarsePointer] = useState(isCoarsePointer)
  const [stamps, setStamps] = useState<DioramaSceneId[]>(() => loadDioramaStamps())
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const guideAutoHideRef = useRef<number | null>(null)
  const breathRef = useRef<BreathDetector | null>(null)
  const manualWindTimerRef = useRef<number | null>(null)
  const lastGustChimeRef = useRef(0)

  const [album, setAlbum] = useState<AlbumEntry[]>(() => loadAlbum())
  const [albumOpen, setAlbumOpen] = useState(initialAlbumOpen)
  const [albumCategory, setAlbumCategory] = useState<DioramaAlbumCategory>('all')
  const [pendingShot, setPendingShot] = useState<string | null>(null)
  const [draftNote, setDraftNote] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingNote, setEditingNote] = useState('')
  const [exportingId, setExportingId] = useState<string | null>(null)

  // Synchronize prop-driven dive transitions cleanly during render (zero setState-in-effect)
  if (diveNonce !== undefined && diveNonce !== handledDiveNonce) {
    setHandledDiveNonce(diveNonce)
    const targetScene = initialSceneId ?? sceneId
    if (initialSceneId) {
      setSceneId(initialSceneId)
      setInteractCount(0)
      setProgress(buildEncounterSnapshot(initialSceneId, new Set()))
    }
    const hour = defaultHourForScene(targetScene)
    setMood(moodForHour(hour))
    setTimeHour(hour)
    setRiding(false)
    setFlightMode(false)
    setWalkMode(true)
  }

  const isCinemaHidden = cinemaHidden ?? localCinemaHidden

  const soundOnRef = useRef(soundOn)
  const mutedRef = useRef(muted)
  const flashSafeRef = useRef(flashSafe)
  const sceneIdRef = useRef(sceneId)
  const loadedSceneRef = useRef<DioramaSceneId>(sceneId)
  const stampsRef = useRef(stamps)
  const walkModeRef = useRef(walkMode)
  const flightModeRef = useRef(flightMode)
  const soundPropRef = useRef(sound)
  const activeMeta = useMemo(
    () => DIORAMA_SCENES.find((s) => s.id === sceneId) ?? DIORAMA_SCENES[0],
    [sceneId],
  )
  const activeMetaRef = useRef(activeMeta)
  const activeRadioCode =
    sceneId === (initialSceneId ?? 'agra') && radioCode ? radioCode : (activeMeta.radio?.code ?? null)

  useEffect(() => {
    soundOnRef.current = soundOn
  }, [soundOn])

  useEffect(() => {
    mutedRef.current = muted
    mixer.setMuted(muted)
  }, [mixer, muted])

  useEffect(() => {
    flashSafeRef.current = flashSafe
  }, [flashSafe])

  useEffect(() => {
    sceneIdRef.current = sceneId
  }, [sceneId])

  useEffect(() => {
    const container = sceneSwitcherRef.current
    const active = container?.querySelector<HTMLElement>('[data-scene-active="true"]')
    if (!container || !active) return
    const left = active.offsetLeft - container.clientWidth / 2 + active.clientWidth / 2
    container.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [sceneId])

  useEffect(() => {
    stampsRef.current = stamps
  }, [stamps])

  useEffect(() => {
    walkModeRef.current = walkMode
  }, [walkMode])

  useEffect(() => {
    flightModeRef.current = flightMode
  }, [flightMode])

  useEffect(() => {
    soundPropRef.current = sound
  }, [sound])

  useEffect(() => {
    activeMetaRef.current = activeMeta
  }, [activeMeta])

  const showToast = useCallback((msg: string, ms = 2600) => {
    setToast(msg)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), ms)
  }, [])

  const closeAlbum = () => {
    setAlbumOpen(false)
    if (albumPreview) onExitWorld?.()
  }

  const playFallbackChimeNote = useCallback((freq: number, timbre: ChimeTimbre) => {
    if (mutedRef.current || !Number.isFinite(freq) || freq <= 0) return
    const ctx = getSharedAudioContext()
    if (!ctx) return
    void resumeSharedAudio()
    const now = ctx.currentTime + 0.008
    const isPiano = timbre === 'piano'
    const dur = isPiano ? 1.5 : 2.2
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.exponentialRampToValueAtTime(isPiano ? 0.11 : 0.095, now + 0.015)
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)

    const over = ctx.createOscillator()
    over.type = 'triangle'
    over.frequency.setValueAtTime(freq * (isPiano ? 2.001 : 2.004), now)
    const overGain = ctx.createGain()
    overGain.gain.value = isPiano ? 0.16 : 0.22

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = Math.min(3400, freq * 3.4)

    osc.connect(env)
    over.connect(overGain).connect(env)
    env.connect(lp).connect(getSharedAudioOutput() ?? ctx.destination)
    osc.start(now)
    over.start(now)
    osc.stop(now + dur + 0.06)
    over.stop(now + dur + 0.06)
  }, [])

  const handlePlayHarpNote = useCallback(
    (noteIndex: number, freq: number, colorHex: string, timbre: ChimeTimbre) => {
      worldRef.current?.triggerNoteSpectacle(noteIndex, colorHex)
      if (mutedRef.current) return
      const sharedSound = soundPropRef.current
      if (sharedSound) {
        if (!sharedSound.isUnlocked) {
          void sharedSound.unlock().then(() => {
            sharedSound.playChimeNote(freq, timbre)
          })
        } else {
          sharedSound.playChimeNote(freq, timbre)
        }
      } else {
        playFallbackChimeNote(freq, timbre)
      }
    },
    [playFallbackChimeNote],
  )

  const triggerWindGustChime = useCallback(() => {
    if (mutedRef.current || !soundOnRef.current) return
    const now = performance.now()
    if (now - lastGustChimeRef.current < 480) return
    lastGustChimeRef.current = now
    const sharedSound = soundPropRef.current
    if (sharedSound) {
      if (sharedSound.isUnlocked) {
        sharedSound.playChime([587.33, 880], 0.04, 1.9)
      } else {
        void sharedSound.unlock().then(() => sharedSound.playChime([587.33, 880], 0.04, 1.9))
      }
    } else {
      void mixer.ensure()
      mixer.playInteractionSfx('snow')
    }
  }, [mixer])

  const stopManualWind = useCallback(() => {
    if (manualWindTimerRef.current !== null) {
      window.clearInterval(manualWindTimerRef.current)
      manualWindTimerRef.current = null
    }
    setManualWindHeld(false)
    setBreathLevel(0)
  }, [])

  const startManualWind = useCallback(() => {
    stopManualWind()
    setManualWindHeld(true)
    setBreathLevel(0.86)
    worldRef.current?.applyWindGust(0.88)
    triggerWindGustChime()
    manualWindTimerRef.current = window.setInterval(() => {
      const pulse = 0.76 + Math.random() * 0.22
      setBreathLevel(pulse)
      worldRef.current?.applyWindGust(pulse)
    }, 95)
  }, [stopManualWind, triggerWindGustChime])

  const handleToggleBreath = async () => {
    if (breathOn) {
      breathRef.current?.stop()
      setBreathOn(false)
      setBreathLevel(0)
      showToast('已关闭吹气生风', 1800)
      return
    }
    if (!breathRef.current) {
      breathRef.current = new BreathDetector()
    }
    const res = await breathRef.current.start((strength, gust) => {
      setBreathLevel(strength)
      worldRef.current?.applyWindGust(strength)
      if (gust) {
        triggerWindGustChime()
      }
    })
    if (!res.ok) {
      setMicUnavailable(true)
      setBreathOn(false)
      setBreathLevel(0)
      showToast('未检测到可用麦克风 · 已切换为「按住起风」体验', 3200)
      return
    }
    setMicUnavailable(false)
    setBreathOn(true)
    showToast('麦克风聆听中 · 轻吹一口气唤起奇境微风', 2800)
  }

  const handleToggleCinema = () => {
    if (onToggleCinemaHidden) {
      onToggleCinemaHidden()
    } else {
      setLocalCinemaHidden((v) => !v)
    }
  }

  // 初始化沉浸式奇境引擎
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let world: DioramaWorld
    try {
      world = new DioramaWorld(
      host,
      sceneIdRef.current,
      (event: DioramaInteractEvent) => {
        setInteractCount(event.count)
        setToast(event.label)
        if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
        toastTimerRef.current = window.setTimeout(
          () => setToast(null),
          event.awakened ? 4200 : 2400,
        )
        if (soundOnRef.current && !mutedRef.current) {
          void mixer.ensure()
          mixer.playInteractionSfx(event.sfx)
        }
        try {
          navigator.vibrate?.(event.awakened ? [20, 30, 30] : 16)
        } catch {
          /* ignore */
        }
      },
      (snap) => {
        setProgress(snap)
        if (snap.awakened) {
          const nextStamps = markDioramaStamp(snap.sceneId)
          setStamps(nextStamps)
          if (guideAutoHideRef.current !== null) window.clearTimeout(guideAutoHideRef.current)
          guideAutoHideRef.current = window.setTimeout(() => setGuideOpen(false), 1800)
        }
      },
      (lost) => setContextLost(lost),
      {
        bloomEnabled: !flashSafeRef.current,
        quality,
        onPlayerPose: (x, z, yaw) => spatialAudioRef.current?.updatePose(x, z, yaw),
        onEchoToken: (event) => {
          setEchoBubble({ id: event.id, message: event.message, createdAt: event.createdAt })
        },
        onModeChange: (mode: DioramaCameraMode) => {
          setWalkMode(mode !== 'orbit')
          setFlightMode(mode === 'flight')
          if (mode === 'flight') {
            showToast(
              isCoarsePointer()
                ? `已御风起飞「${activeMetaRef.current.short}」· 左摇杆移动 · 右摇杆转向`
                : `已御风起飞「${activeMetaRef.current.short}」· WASD 飞行 · Space/R 攀升 · Q 下降 · F 降落`,
              3200,
            )
          } else if (mode === 'walk' && flightModeRef.current) {
            showToast(`已降落至「${activeMetaRef.current.short}」漫步视角`, 2200)
          }
        },
        onRideChange: (isRiding: boolean) => {
          setRiding(isRiding)
          if (isRiding) {
            showToast('已登上黄浦江游轮二层船头甲板 · 拖拽 360° 环顾 · WASD 下船', 3000)
          }
        },
      },
    )
    } catch {
      queueMicrotask(() => setContextLost(true))
      return
    }
    worldRef.current = world
    if (import.meta.env.DEV) {
      ;(window as unknown as { __diorama?: DioramaWorld }).__diorama = world
    }
    return () => {
      world.dispose()
      worldRef.current = null
      breathRef.current?.stop()
      if (manualWindTimerRef.current !== null) window.clearInterval(manualWindTimerRef.current)
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
      if (guideAutoHideRef.current !== null) window.clearTimeout(guideAutoHideRef.current)
    }
  }, [mixer, quality, showToast])

  useEffect(() => {
    mixer.revive()
    return () => mixer.dispose()
  }, [mixer])

  useEffect(() => {
    let alive = true
    const sync = () => {
      void loadAlbumAsync().then((loaded) => {
        if (alive) setAlbum(loaded)
      })
    }
    sync()
    const unsub = subscribeAlbum(sync)
    return () => {
      alive = false
      unsub()
    }
  }, [])

  // 切换立体场景时才重建世界；首次进入由构造函数完成，避免同一场景构建两次
  useEffect(() => {
    const world = worldRef.current
    if (!world) return
    if (loadedSceneRef.current !== sceneId) {
      world.loadScene(sceneId, stampsRef.current.includes(sceneId))
      loadedSceneRef.current = sceneId
    }
    setVantageLabel(world.getVantageLabel() ?? null)
    setRideAvailable(Boolean(world.hasRideAnchor()))
    if (!albumPreview) onRecordCity?.(activeMeta.city)
  }, [activeMeta.city, albumPreview, onRecordCity, sceneId])

  useEffect(() => {
    let alive = true
    queueMicrotask(() => {
      if (alive) setEchoBubble(null)
    })
    const seedCode = sceneManifest(sceneId).radio?.code ?? null
    const primaryCode = activeRadioCode ?? seedCode
    if (!primaryCode) return

    const loadEchoes = async () => {
      const primary = await getRadioSignal(primaryCode)
      if (!alive) return
      let echoes = primary?.echoes ?? []
      if (echoes.length === 0 && seedCode && seedCode !== primaryCode) {
        const seed = await getRadioSignal(seedCode)
        if (!alive) return
        echoes = seed?.echoes ?? []
      }
      setEchoLayer({
        sceneId,
        tokens: echoes.slice(0, 3).map((echo) => ({
          id: echo.id,
          message: echo.message,
          createdAt: echo.createdAt,
        })),
      })
    }

    void loadEchoes().catch(() => {
      if (alive) setEchoLayer({ sceneId, tokens: [] })
    })
    return () => {
      alive = false
    }
  }, [activeRadioCode, sceneId])

  useEffect(() => {
    worldRef.current?.setEchoTokens(echoLayer.sceneId === sceneId ? echoLayer.tokens : [])
  }, [echoLayer, sceneId])

  // 声音/静音变化只影响混音，不再重载整个 3D 场景
  useEffect(() => {
    mixer.setKind(activeMeta.ambience)
    mixer.setVolume(0.5)
    mixer.setActive(soundOn)
    if (soundOn && !muted) {
      void mixer.ensure()
      mixer.startStation(activeMeta.city)
    } else {
      mixer.stopStation()
    }
  }, [activeMeta.ambience, activeMeta.city, mixer, muted, soundOn])

  useEffect(() => {
    const audio = new SpatialSceneAudio()
    spatialAudioRef.current = audio
    audio.setScene(sceneIdRef.current)
    return () => {
      audio.dispose()
      if (spatialAudioRef.current === audio) spatialAudioRef.current = null
    }
  }, [])

  useEffect(() => {
    spatialAudioRef.current?.setScene(sceneId)
  }, [sceneId])

  useEffect(() => {
    const audio = spatialAudioRef.current
    if (!audio) return
    audio.setMuted(muted || !soundOn)
    audio.setVolume(settings.masterVolume * settings.ambienceVolume)
    audio.setPaused(flowPaused)
  }, [flowPaused, muted, settings.ambienceVolume, settings.masterVolume, soundOn])

  useEffect(() => {
    worldRef.current?.setAutoOrbit(autoOrbit)
  }, [autoOrbit])

  useEffect(() => {
    worldRef.current?.setZoomPreset(zoomPreset)
  }, [zoomPreset])

  useEffect(() => {
    worldRef.current?.setBloomEnabled(!flashSafe)
    worldRef.current?.setFlashSafe(flashSafe)
  }, [flashSafe])

  useEffect(() => {
    worldRef.current?.setWeather(weather)
  }, [weather])

  useEffect(() => {
    worldRef.current?.setInputPaused(Boolean(pendingShot || albumOpen || harpOpen))
  }, [albumOpen, harpOpen, pendingShot])

  useEffect(() => {
    worldRef.current?.setFlowPaused(flowPaused)
  }, [flowPaused])

  useEffect(() => {
    const world = worldRef.current
    if (!world) return
    if (flightMode) {
      world.setFlightMode(true)
    } else if (walkMode) {
      if (world.isFlightMode()) {
        world.setFlightMode(false)
      } else {
        world.setWalkMode(true)
      }
    } else {
      world.setWalkMode(false)
    }
  }, [walkMode, flightMode])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (pendingShot || albumOpen || harpOpen) return
      const active = document.activeElement as HTMLElement | null
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return
      }
      if (event.code === 'KeyN' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        const next = !walkModeRef.current
        setFlightMode(false)
        setWalkMode(next)
        setToast(
          next
            ? `已走进「${activeMeta.short}」场景漫步 · 拖拽 360° 环顾 · WASD 漫步 · F 飞行 · N 回到观景`
            : `已回到「${activeMeta.short}」观景视角`,
        )
        if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
        toastTimerRef.current = window.setTimeout(() => setToast(null), next ? 2800 : 2000)
      } else if (event.code === 'Escape' && (flightModeRef.current || walkModeRef.current)) {
        if (flightModeRef.current) {
          setFlightMode(false)
        } else {
          setWalkMode(false)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeMeta.short, albumOpen, harpOpen, pendingShot])

  const handleToggleWalkMode = () => {
    const next = !walkMode
    setFlightMode(false)
    setWalkMode(next)
    showToast(
      next
        ? coarsePointer
          ? `已走进「${activeMeta.short}」 · 左摇杆移动 · 右摇杆视角 · 点击奇遇`
          : `已走进「${activeMeta.short}」场景漫步 · 拖拽 360° 环顾 · WASD 漫步 · F 飞行 · N 回到观景`
        : `已回到「${activeMeta.short}」观景视角`,
      next ? 2800 : 2000,
    )
  }

  const handleToggleFlightMode = () => {
    if (flightMode) {
      setFlightMode(false)
      showToast(`已降落至「${activeMeta.short}」漫步视角`, 2200)
      return
    }
    setWalkMode(true)
    setFlightMode(true)
    showToast(
      coarsePointer
        ? `已御风起飞「${activeMeta.short}」 · 左摇杆移动 · 右摇杆转向`
        : `已御风起飞「${activeMeta.short}」· WASD 飞行 · Space/R 攀升 · Q 下降 · F 降落`,
      3200,
    )
  }

  const handleTouchMove = useCallback((x: number, y: number) => {
    worldRef.current?.setMoveAxis(x, y)
  }, [])

  const handleTouchLook = useCallback((x: number, y: number) => {
    worldRef.current?.setLookAxis(x, y)
  }, [])

  const handleTriggerEncounter = (goalId: string) => {
    if (soundOn && !muted) void mixer.ensure()
    worldRef.current?.triggerEncounterById(goalId)
  }

  const switchScene = (nextId: DioramaSceneId) => {
    if (guideAutoHideRef.current !== null) {
      window.clearTimeout(guideAutoHideRef.current)
      guideAutoHideRef.current = null
    }
    setSceneId(nextId)
    const hour = defaultHourForScene(nextId)
    setMood(moodForHour(hour))
    setTimeHour(hour)
    setRiding(false)
    setFlightMode(false)
    setWalkMode(true)
    setInteractCount(0)
    setProgress(buildEncounterSnapshot(nextId, new Set()))
  }

  const handleGuideNextGoal = () => {
    const msg = worldRef.current?.focusNextEncounter()
    if (msg) showToast(msg, 3400)
  }

  const handleReplayFinale = () => {
    worldRef.current?.replayFinale()
    if (soundOn && !muted) {
      void mixer.ensure()
      mixer.playInteractionSfx('celebrate')
    }
    showToast(`重放 · ${activeMeta.stampTitle}`, 3000)
  }

  const handleAwakenAll = () => {
    if (soundOn && !muted) void mixer.ensure()
    worldRef.current?.awakenAll()
  }

  const takePhoto = () => {
    const dataUrl = worldRef.current?.captureFrame(filmFilter)
    if (!dataUrl) {
      showToast('画面正在渲染，请稍后再按快门')
      return
    }
    if (soundOn && !muted) {
      void mixer.ensure()
      mixer.playInteractionSfx('shutter')
    }
    try {
      navigator.vibrate?.([18, 28, 12])
    } catch {
      /* ignore */
    }
    if (!flashSafe) {
      setShutterFlash(true)
      window.setTimeout(() => setShutterFlash(false), 260)
    }
    setPendingShot(dataUrl)
    setDraftNote('')
    setViewfinder(false)
  }

  const saveShotAndMaybeSend = (goToPost: boolean) => {
    if (!pendingShot) return
    const isAwakened = progress.awakened || stamps.includes(activeMeta.id)
    const entry: AlbumEntry = {
      id: `alb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sceneId: activeMeta.id,
      sceneTitle: activeMeta.title,
      city: activeMeta.city,
      mood,
      image: pendingShot,
      note: draftNote.trim() || activeMeta.loreNote,
      interactions: interactCount,
      createdAt: Date.now(),
      promiseQuote: relay.promise || relay.wish,
      awakened: isAwakened,
      stampTitle: isAwakened ? activeMeta.stampTitle : undefined,
    }
    const next = saveAlbumEntry(entry)
    setAlbum(next)
    setPendingShot(null)
    setDraftNote('')
    if (goToPost && onSendToPost) {
      onSendToPost(entry)
      return
    }
    showToast(`已收录进纪念册（共 ${next.length} 帧）`)
  }

  const handleSaveEdit = (id: string) => {
    const next = updateAlbumNote(id, editingNote.trim() || '留给此刻的温柔记忆。')
    setAlbum(next)
    setEditingId(null)
    setEditingNote('')
    showToast('留言已更新')
  }

  const handleDelete = (id: string) => {
    const next = deleteAlbumEntry(id)
    setAlbum(next)
    showToast('已从纪念册移除')
  }

  const handleExport = async (entry: AlbumEntry) => {
    if (exportingId) return
    setExportingId(entry.id)
    try {
      await exportAlbumCardPng(entry)
      showToast('高清纪念页已保存')
    } catch {
      showToast('导出失败，请重试')
    } finally {
      setExportingId(null)
    }
  }

  const filteredAlbum = useMemo(() => {
    if (albumCategory === 'meadow') return album.filter((e) => e.sceneId === 'meadow')
    if (albumCategory === 'postcard') return album.filter((e) => e.sceneId === 'postcard')
    if (albumCategory === 'diorama') {
      return album.filter((e) => e.sceneId !== 'meadow' && e.sceneId !== 'postcard')
    }
    return album
  }, [album, albumCategory])

  const stampUnlockedHere = progress.awakened || stamps.includes(activeMeta.id)
  const touchControlsVisible =
    coarsePointer &&
    walkMode &&
    !isCinemaHidden &&
    !pendingShot &&
    !albumOpen &&
    !harpOpen &&
    !worldMenuOpen &&
    !toolsOpen &&
    !breathOn &&
    !viewfinder &&
    !contextLost

  useEffect(() => {
    if (!touchControlsVisible) worldRef.current?.clearTouchInput()
  }, [touchControlsVisible])

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#0c1324] select-none">
      {/* 全屏沉浸奇境 3D 场景 */}
      <div
        ref={hostRef}
        className={`absolute inset-0 transition-[filter] duration-300 ${
          filmFilter === 'warm'
            ? '[filter:sepia(0.14)_saturate(1.12)]'
            : filmFilter === 'cinema'
              ? '[filter:contrast(1.06)_saturate(0.92)_hue-rotate(-6deg)]'
              : ''
        }`}
      />

      <DioramaCameraOverlay
        shutterFlash={shutterFlash}
        viewfinder={viewfinder}
        pendingShot={Boolean(pendingShot)}
        albumOpen={albumOpen}
        isCinemaHidden={isCinemaHidden}
        city={activeMeta.city}
        mood={mood}
      />

      <DioramaLegacyChrome
        immersive={immersive}
        isCinemaHidden={isCinemaHidden}
        activeMeta={activeMeta}
        sceneCount={DIORAMA_SCENES.length}
        relay={relay}
        onGoPrologue={onGoPrologue}
        guideOpen={guideOpen}
        onGuideOpenChange={setGuideOpen}
        stampUnlocked={stampUnlockedHere}
        progress={progress}
        onReplayFinale={handleReplayFinale}
        onAwakenAll={handleAwakenAll}
        onGuideNextGoal={handleGuideNextGoal}
        onTriggerEncounter={handleTriggerEncounter}
        mood={mood}
        onMoodChange={setMood}
        autoOrbit={autoOrbit}
        onToggleAutoOrbit={() => setAutoOrbit((value) => !value)}
        onResetView={() => {
          setZoomPreset('standard')
          worldRef.current?.resetView()
        }}
        soundOn={soundOn}
        onToggleSound={() => {
          const next = !soundOn
          setSoundOn(next)
          mixer.setActive(next)
          if (next && !muted) {
            void mixer.ensure()
            mixer.startStation(activeMeta.city)
          } else {
            mixer.stopStation()
          }
        }}
        micUnavailable={micUnavailable}
        breathOn={breathOn}
        breathLevel={breathLevel}
        onToggleBreath={() => {
          void handleToggleBreath()
        }}
        manualWindHeld={manualWindHeld}
        onStartManualWind={startManualWind}
        onStopManualWind={stopManualWind}
        harpOpen={harpOpen}
        onToggleHarp={() => setHarpOpen((value) => !value)}
        onToggleCinema={handleToggleCinema}
        albumCount={album.length}
        stampsCount={stamps.length}
        onOpenAlbum={() => setAlbumOpen(true)}
      />

      <DioramaImmersiveChrome
        immersive={immersive}
        isCinemaHidden={isCinemaHidden}
        pendingShot={Boolean(pendingShot)}
        albumOpen={albumOpen}
        onExitWorld={onExitWorld}
        activeMeta={activeMeta}
        progress={progress}
        worldMenuOpen={worldMenuOpen}
        onWorldMenuOpenChange={setWorldMenuOpen}
        toolsOpen={toolsOpen}
        onToolsOpenChange={setToolsOpen}
        sceneId={sceneId}
        stamps={stamps}
        curatedScenes={CURATED_DIORAMA_SCENES}
        onSelectScene={switchScene}
        radioCode={activeRadioCode}
        worldTitle={worldTitle}
        muted={muted}
        harpOpen={harpOpen}
        onToggleHarp={() => setHarpOpen((value) => !value)}
        micUnavailable={micUnavailable}
        breathOn={breathOn}
        onToggleBreath={() => {
          void handleToggleBreath()
        }}
        onStartManualWind={startManualWind}
        onStopManualWind={stopManualWind}
        flowPaused={flowPaused}
        onToggleFlowPaused={() => setFlowPaused((value) => !value)}
        albumCount={album.length}
        onOpenAlbum={() => setAlbumOpen(true)}
        vantageLabel={vantageLabel}
        onTeleportVantage={() => {
          worldRef.current?.teleportToVantage()
          setWalkMode(true)
          setFlightMode(false)
          setToolsOpen(false)
          showToast(`已抵达${vantageLabel}`, 2600)
        }}
        viewfinder={viewfinder}
        onToggleViewfinder={() => setViewfinder((value) => !value)}
        onToggleCinema={handleToggleCinema}
      />

      <DioramaFloatingHarp
        open={harpOpen}
        pendingShot={Boolean(pendingShot)}
        albumOpen={albumOpen}
        isCinemaHidden={isCinemaHidden}
        onClose={() => setHarpOpen(false)}
        onPlayNote={handlePlayHarpNote}
      />

      <DioramaSceneHud
        toast={toast}
        isCinemaHidden={isCinemaHidden}
        immersive={immersive}
        walkMode={walkMode}
        pendingShot={Boolean(pendingShot)}
        albumOpen={albumOpen}
        sceneId={sceneId}
        activeMeta={activeMeta}
        progress={progress}
        touchControlsVisible={touchControlsVisible}
        onTriggerEncounter={handleTriggerEncounter}
        onTouchMove={handleTouchMove}
        onTouchLook={handleTouchLook}
      />

      {echoBubble && !albumOpen && !pendingShot && (
        <EchoTokenBubble token={echoBubble} onClose={() => setEchoBubble(null)} />
      )}

      <DioramaDock
        immersive={immersive}
        pendingShot={Boolean(pendingShot)}
        albumOpen={albumOpen}
        isCinemaHidden={isCinemaHidden}
        walkMode={walkMode}
        flightMode={flightMode}
        coarsePointer={coarsePointer}
        mood={mood}
        timeHour={timeHour}
        weather={weather}
        riding={riding}
        rideAvailable={rideAvailable}
        flowPaused={flowPaused}
        harpOpen={harpOpen}
        viewfinder={viewfinder}
        zoomPreset={zoomPreset}
        filmFilter={filmFilter}
        sceneId={sceneId}
        stamps={stamps}
        scenes={DIORAMA_SCENES}
        sceneSwitcherRef={sceneSwitcherRef}
        handleToggleWalkMode={handleToggleWalkMode}
        handleToggleFlightMode={handleToggleFlightMode}
        takePhoto={takePhoto}
        onMoodChange={(next: DioramaMood) => {
          const nextHour = next === 'dawn' ? 6.3 : next === 'night' ? 21.5 : 18.1
          setMood(next)
          setTimeHour(nextHour)
          worldRef.current?.setMood(next)
        }}
        onTimeChange={(next: number) => {
          setTimeHour(next)
          setMood(moodForHour(next))
          worldRef.current?.setTimeOfDay(next)
        }}
        onCycleWeather={() =>
          setWeather((current) => (current === 'clear' ? 'rain' : current === 'rain' ? 'snow' : 'clear'))
        }
        onToggleRiding={() => worldRef.current?.setRidingMode(!riding)}
        onToggleFlowPaused={() => setFlowPaused((current) => !current)}
        onToggleViewfinder={() => setViewfinder((current) => !current)}
        onZoomPreset={setZoomPreset}
        onFilmFilter={setFilmFilter}
        onSelectScene={switchScene}
      />

      {/* 拍照留言与纪念册总览 */}
      {pendingShot && (
        <DioramaPhotoComposer
          shot={pendingShot}
          city={activeMeta.city}
          title={activeMeta.title}
          stampTitle={activeMeta.stampTitle}
          loreNote={activeMeta.loreNote}
          stampUnlocked={stampUnlockedHere}
          draftNote={draftNote}
          canSendToPost={Boolean(onSendToPost)}
          onDraftNoteChange={setDraftNote}
          onClose={() => setPendingShot(null)}
          onSave={saveShotAndMaybeSend}
        />
      )}

      <DioramaAlbumOverlay
        open={albumOpen}
        immersive={immersive}
        scenes={DIORAMA_SCENES}
        album={album}
        filteredAlbum={filteredAlbum}
        stamps={stamps}
        albumCategory={albumCategory}
        memories={relay.memories}
        editingId={editingId}
        editingNote={editingNote}
        exportingId={exportingId}
        canSendToPost={Boolean(onSendToPost)}
        onClose={closeAlbum}
        onCategoryChange={setAlbumCategory}
        onSelectScene={switchScene}
        onEditingNoteChange={setEditingNote}
        onStartEdit={(entry) => {
          setEditingId(entry.id)
          setEditingNote(entry.note)
        }}
        onCancelEdit={() => setEditingId(null)}
        onSaveEdit={handleSaveEdit}
        onSendToPost={(entry) => onSendToPost?.(entry)}
        onExport={(entry) => {
          void handleExport(entry)
        }}
        onDelete={handleDelete}
      />

      <DioramaContextFallback lost={contextLost} />

    </main>
  )
}
