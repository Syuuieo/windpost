import type { AlbumEntry } from '../../services/albumStorage'

export function moodBadgeLabel(mood: AlbumEntry['mood']) {
  return mood === 'dawn' ? '晨曦' : mood === 'night' ? '星夜' : '黄昏'
}

export function formatStamp(ts: number) {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${m}.${day} ${hh}:${mm}`
}
