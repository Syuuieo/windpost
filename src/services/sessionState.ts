import type { FocusPoint } from '../types/vision'

export type RadioFilterKind = 'all' | 'world3d' | 'user' | 'stamped'

export interface RadioSessionState {
  sort: 'new' | 'hot'
  region: string
  searchQuery: string
  filterKind: RadioFilterKind
  selectedCity: string | null
  cutaway: boolean
  cameraQuat: [number, number, number, number] | null
  cameraZoom: number | null
}

export interface MailboxDraftState {
  title: string
  sender: string
  city: string
  letter: string
  weather: string
  scentTag: string
  sticker: string
  stampId: string
  frameId: string
  particles: string
  ambience: string
  tempC: number
  windLevel: number
  step: 1 | 2 | 3
  presetId: string | null
  focus: FocusPoint[]
}

const RADIO_SESSION_KEY = 'vision6371:radio_session_v1'
const MAILBOX_DRAFT_KEY = 'vision6371:mailbox_draft_v1'

export const DEFAULT_RADIO_SESSION: RadioSessionState = {
  sort: 'new',
  region: 'all',
  searchQuery: '',
  filterKind: 'all',
  selectedCity: null,
  cutaway: false,
  cameraQuat: null,
  cameraZoom: null,
}

let radioMemory: RadioSessionState = { ...DEFAULT_RADIO_SESSION }
let mailboxMemoryDraft: MailboxDraftState | null = null
let mailboxMemoryImage: string | null = null

function safeSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function loadRadioSession(): RadioSessionState {
  const storage = safeSessionStorage()
  if (!storage) return { ...radioMemory }
  try {
    const raw = storage.getItem(RADIO_SESSION_KEY)
    if (!raw) return { ...radioMemory }
    const parsed = JSON.parse(raw) as Partial<RadioSessionState>
    const quat =
      Array.isArray(parsed.cameraQuat) &&
      parsed.cameraQuat.length === 4 &&
      parsed.cameraQuat.every((v) => typeof v === 'number' && Number.isFinite(v))
        ? (parsed.cameraQuat as [number, number, number, number])
        : null
    const filterKind: RadioFilterKind =
      parsed.filterKind === 'world3d' ||
      parsed.filterKind === 'user' ||
      parsed.filterKind === 'stamped'
        ? parsed.filterKind
        : 'all'
    radioMemory = {
      sort: parsed.sort === 'hot' ? 'hot' : 'new',
      region: typeof parsed.region === 'string' && parsed.region ? parsed.region : 'all',
      searchQuery: typeof parsed.searchQuery === 'string' ? parsed.searchQuery : '',
      filterKind,
      selectedCity: typeof parsed.selectedCity === 'string' ? parsed.selectedCity : null,
      cutaway: Boolean(parsed.cutaway),
      cameraQuat: quat,
      cameraZoom:
        typeof parsed.cameraZoom === 'number' && Number.isFinite(parsed.cameraZoom)
          ? parsed.cameraZoom
          : null,
    }
    return { ...radioMemory }
  } catch {
    return { ...radioMemory }
  }
}

export function saveRadioSession(patch: Partial<RadioSessionState>): RadioSessionState {
  const base = loadRadioSession()
  radioMemory = { ...base, ...patch }
  const storage = safeSessionStorage()
  if (storage) {
    try {
      storage.setItem(RADIO_SESSION_KEY, JSON.stringify(radioMemory))
    } catch {
      /* ignore quota or disabled sessionStorage */
    }
  }
  return { ...radioMemory }
}

export function loadMailboxDraft(): { draft: MailboxDraftState | null; image: string | null } {
  const storage = safeSessionStorage()
  if (!storage) {
    return {
      draft: mailboxMemoryDraft ? { ...mailboxMemoryDraft } : null,
      image: mailboxMemoryImage,
    }
  }
  try {
    const raw = storage.getItem(MAILBOX_DRAFT_KEY)
    if (!raw) {
      return {
        draft: mailboxMemoryDraft ? { ...mailboxMemoryDraft } : null,
        image: mailboxMemoryImage,
      }
    }
    const parsed = JSON.parse(raw) as Partial<MailboxDraftState>
    if (typeof parsed.title !== 'string' || typeof parsed.city !== 'string') {
      return { draft: null, image: mailboxMemoryImage }
    }
    const step = parsed.step === 2 || parsed.step === 3 ? parsed.step : 1
    const draft: MailboxDraftState = {
      title: parsed.title,
      sender: typeof parsed.sender === 'string' ? parsed.sender : '',
      city: parsed.city,
      letter: typeof parsed.letter === 'string' ? parsed.letter : '',
      weather: typeof parsed.weather === 'string' ? parsed.weather : '',
      scentTag: typeof parsed.scentTag === 'string' ? parsed.scentTag : '',
      sticker: typeof parsed.sticker === 'string' ? parsed.sticker : '',
      stampId: typeof parsed.stampId === 'string' ? parsed.stampId : '',
      frameId: typeof parsed.frameId === 'string' ? parsed.frameId : 'navy-gold',
      particles: typeof parsed.particles === 'string' ? parsed.particles : 'none',
      ambience: typeof parsed.ambience === 'string' ? parsed.ambience : 'wind',
      tempC: typeof parsed.tempC === 'number' && Number.isFinite(parsed.tempC) ? parsed.tempC : 18,
      windLevel:
        typeof parsed.windLevel === 'number' && Number.isFinite(parsed.windLevel) ? parsed.windLevel : 1,
      step,
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : null,
      focus: Array.isArray(parsed.focus) ? parsed.focus.slice(0, 3) : [],
    }
    mailboxMemoryDraft = draft
    return { draft: { ...draft }, image: mailboxMemoryImage }
  } catch {
    return {
      draft: mailboxMemoryDraft ? { ...mailboxMemoryDraft } : null,
      image: mailboxMemoryImage,
    }
  }
}

export function saveMailboxDraft(draft: MailboxDraftState, inMemoryImage?: string | null): void {
  mailboxMemoryDraft = { ...draft }
  if (inMemoryImage !== undefined) {
    mailboxMemoryImage = inMemoryImage
  }
  const storage = safeSessionStorage()
  if (storage) {
    try {
      storage.setItem(MAILBOX_DRAFT_KEY, JSON.stringify(mailboxMemoryDraft))
    } catch {
      /* ignore quota */
    }
  }
}

export function clearMailboxDraft(): void {
  mailboxMemoryDraft = null
  mailboxMemoryImage = null
  const storage = safeSessionStorage()
  if (storage) {
    try {
      storage.removeItem(MAILBOX_DRAFT_KEY)
    } catch {
      /* ignore */
    }
  }
}

export function resetSessionStateForTest(): void {
  radioMemory = { ...DEFAULT_RADIO_SESSION }
  clearMailboxDraft()
  const storage = safeSessionStorage()
  if (storage) {
    try {
      storage.removeItem(RADIO_SESSION_KEY)
    } catch {
      /* ignore */
    }
  }
}
