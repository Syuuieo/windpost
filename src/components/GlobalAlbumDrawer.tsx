import { useEffect, useMemo, useState } from 'react'
import { DIORAMA_SCENES } from '../worlds/scenes'
import {
  deleteAlbumEntry,
  loadAlbum,
  loadAlbumAsync,
  loadDioramaStamps,
  subscribeAlbum,
  updateAlbumNote,
  type AlbumEntry,
  type DioramaSceneId,
} from '../services/albumStorage'
import { exportAlbumCardPng } from '../utils/albumExport'
import { pushModal } from '../utils/modalStack'
import type { StoryRelayState } from '../utils/storyRelay'
import type { CloudDiveMode } from './CloudDiveOverlay'
import { formatStamp, moodBadgeLabel } from './diorama/albumFormat'

type AlbumCategory = 'all' | 'diorama' | 'meadow' | 'postcard'

interface GlobalAlbumDrawerProps {
  open: boolean
  relay: StoryRelayState
  onClose: () => void
  onDiveWorld: (sceneId: DioramaSceneId, title: string, mode: CloudDiveMode, radioCode?: string | null) => void
  onSendToPost: (entry: AlbumEntry) => void
}

export function GlobalAlbumDrawer({
  open,
  relay,
  onClose,
  onDiveWorld,
  onSendToPost,
}: GlobalAlbumDrawerProps) {
  const [album, setAlbum] = useState<AlbumEntry[]>(() => loadAlbum())
  const [stamps, setStamps] = useState<DioramaSceneId[]>(() => loadDioramaStamps())
  const [category, setCategory] = useState<AlbumCategory>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingNote, setEditingNote] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [exportingId, setExportingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    return pushModal('global-album', onClose)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    let alive = true
    const sync = () => {
      if (!alive) return
      setAlbum(loadAlbum())
      setStamps(loadDioramaStamps())
      void loadAlbumAsync().then((hydrated) => {
        if (alive) setAlbum(hydrated)
      })
    }
    sync()
    const unsub = subscribeAlbum(sync)
    return () => {
      alive = false
      unsub()
    }
  }, [open])

  const filteredAlbum = useMemo(() => {
    if (category === 'all') return album
    if (category === 'diorama') return album.filter((e) => e.sceneId !== 'meadow' && e.sceneId !== 'postcard')
    return album.filter((e) => e.sceneId === category)
  }, [album, category])

  if (!open) return null

  const handleExport = async (entry: AlbumEntry) => {
    setExportingId(entry.id)
    try {
      await exportAlbumCardPng(entry)
      setNotice('纪念页已导出为 PNG')
    } catch {
      setNotice('导出失败，请稍后重试')
    } finally {
      setExportingId(null)
    }
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-label="风信纪念册"
      className="fixed inset-0 z-[75] m-0 flex h-dvh max-h-none w-screen max-w-none items-center justify-center border-0 bg-transparent px-4 py-6"
    >
      <button
        type="button"
        aria-label="关闭纪念册"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-[#030712]/76 backdrop-blur-sm"
      />
      <div className="cinema-surface animate-fade-up no-scrollbar relative z-10 max-h-[88dvh] w-full max-w-[860px] overflow-y-auto rounded-[28px] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="cinema-gem h-2 w-2 bg-signal shadow-[0_0_10px_rgba(242,194,139,0.9)]" />
              <span className="hud-label text-signal/85">KEEPSAKE ALBUM · 风信奇境馆纪念册</span>
            </div>
            <h2 className="mt-1.5 font-serif text-[22px] font-normal tracking-[0.08em] text-[#fff8ee]">
              {DIORAMA_SCENES.length} 座奇境印记与立体留影 ({album.length})
            </h2>
            <p className="mt-1 font-serif text-[12px] text-white/58">
              点击任意奇境卡片直接潜入现场；点亮全部机关即可收集专属印记。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭纪念册"
            className="rounded-full border border-white/14 bg-white/[0.05] px-3.5 py-1.5 font-serif text-[12px] text-white/75 transition hover:border-signal/55 hover:text-signal"
          >
            收起 ×
          </button>
        </div>

        {notice && (
          <div className="mt-3 rounded-xl border border-signal/35 bg-signal/10 px-3.5 py-2 font-serif text-[12px] text-signal">
            {notice}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {DIORAMA_SCENES.map((scene) => {
            const earned = stamps.includes(scene.id)
            const encounterCount = scene.encounters.length
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  onClose()
                  onDiveWorld(
                    scene.id,
                    scene.id === 'core' ? '地心深处 · 落日六号' : scene.title,
                    scene.id === 'core' ? 'core' : 'cloud',
                    scene.radio?.code ?? null,
                  )
                }}
                className={`rounded-2xl border p-3 text-left transition ${
                  earned
                    ? 'border-signal/40 bg-signal/[0.08] hover:border-signal/65'
                    : 'border-white/10 bg-white/[0.02] hover:border-signal/40 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-[12.5px] text-[#fff8ee]">{scene.short}</span>
                  <span
                    className={`cinema-gem h-2 w-2 ${
                      earned ? 'bg-signal shadow-[0_0_8px_rgba(242,194,139,0.9)]' : 'border border-white/30'
                    }`}
                  />
                </div>
                <div className="mt-1 font-serif text-[11px] text-signal/88">
                  {earned ? `◆ ${scene.stampTitle}` : `待唤醒 ${encounterCount} 处机关`}
                </div>
              </button>
            )
          })}
        </div>

        <div className="cinema-rule my-4" />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `全部 (${album.length})` },
              {
                id: 'diorama',
                label: `沉浸奇境 (${album.filter((e) => e.sceneId !== 'meadow' && e.sceneId !== 'postcard').length})`,
              },
              {
                id: 'meadow',
                label: `序章草原 (${album.filter((e) => e.sceneId === 'meadow').length})`,
              },
              {
                id: 'postcard',
                label: `现实透镜 (${album.filter((e) => e.sceneId === 'postcard').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id as AlbumCategory)}
                className={`rounded-full px-3 py-1 font-serif text-[11.5px] transition ${
                  category === tab.id
                    ? 'bg-signal font-medium text-[#170f07]'
                    : 'border border-white/12 text-white/70 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10.5px] text-white/48">
            STAMPS {stamps.length}/{DIORAMA_SCENES.length}
          </span>
        </div>

        {filteredAlbum.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center">
            <p className="font-serif text-[15px] text-[#fff8ee]/88">
              {album.length === 0 ? '纪念册还空着' : '当前分类暂无留影'}
            </p>
            <p className="mt-2 font-serif text-[12.5px] leading-[1.8] text-white/55">
              点击上方任意奇境卡片潜入现场拍摄留影，或使用顶部「传感透镜」采集真实光影。
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredAlbum.map((entry) => {
              const isEditing = editingId === entry.id
              const confirming = confirmDeleteId === entry.id
              return (
                <article
                  key={entry.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-white/[0.03]"
                >
                  <div className="relative aspect-video overflow-hidden bg-black/40">
                    <img
                      src={entry.image}
                      alt={entry.sceneTitle}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-full border border-white/16 bg-[#070e1f]/70 px-2.5 py-0.5 font-serif text-[10.5px] text-[#fff8ee] backdrop-blur-md">
                      {entry.city} · {moodBadgeLabel(entry.mood)}
                    </span>
                    {entry.awakened && (
                      <span className="absolute bottom-2.5 left-2.5 rounded-full border border-signal/55 bg-[#0a1224]/78 px-2.5 py-0.5 font-serif text-[10px] text-signal backdrop-blur-md">
                        ◆ {entry.stampTitle ?? '奇境印记'}
                      </span>
                    )}
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-black/45 px-2 py-0.5 font-mono text-[10px] text-white/70">
                      {formatStamp(entry.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="font-serif text-[14px] tracking-[0.04em] text-signal">
                      {entry.sceneTitle}
                    </div>

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          value={editingNote}
                          onChange={(event) => setEditingNote(event.target.value)}
                          rows={2}
                          maxLength={140}
                          className="w-full resize-none rounded-xl border border-signal/45 bg-[#070e1f]/80 px-2.5 py-1.5 font-serif text-[12.5px] text-[#fff8ee] outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-full border border-white/14 px-2.5 py-1 font-serif text-[11px] text-white/65"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = updateAlbumNote(entry.id, editingNote.trim() || '这一刻的风声')
                              setAlbum(next)
                              setEditingId(null)
                            }}
                            className="rounded-full bg-signal px-3 py-1 font-serif text-[11px] font-medium text-[#170f07]"
                          >
                            保存留言
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 flex-1 font-serif text-[12.5px] leading-[1.75] text-white/82">
                        “{entry.note}”
                      </p>
                    )}

                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => void handleExport(entry)}
                        disabled={exportingId === entry.id}
                        className="rounded-full border border-signal/40 bg-signal/12 px-2.5 py-1 font-serif text-[11px] text-signal transition hover:bg-signal/22"
                      >
                        {exportingId === entry.id ? '导出中…' : '保存 PNG'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose()
                          onSendToPost(entry)
                        }}
                        className="rounded-full border border-white/16 bg-white/[0.04] px-2.5 py-1 font-serif text-[11px] text-white/84 transition hover:border-signal/50 hover:text-signal"
                      >
                        寄出此景
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(entry.id)
                          setEditingNote(entry.note)
                          setConfirmDeleteId(null)
                        }}
                        className="rounded-full border border-white/12 px-2.5 py-1 font-serif text-[11px] text-white/65 transition hover:text-white"
                      >
                        改留言
                      </button>
                      {confirming ? (
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAlbum(deleteAlbumEntry(entry.id))
                              setConfirmDeleteId(null)
                            }}
                            className="rounded-full border border-ember/55 bg-ember/15 px-2.5 py-1 font-serif text-[11px] text-ember"
                          >
                            确认删
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full px-2 py-1 font-serif text-[11px] text-white/55"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          className="ml-auto rounded-full px-2 py-1 font-serif text-[11px] text-white/45 transition hover:text-ember"
                        >
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {relay.memories.length > 0 && (
          <>
            <div className="cinema-rule-cool my-5" />
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-[13px] tracking-[0.1em] text-signal/88">
                  序章 · 草原实拍胶片 ({relay.memories.length} 帧)
                </h3>
                <span className="font-serif text-[11px] text-white/48">点击任意胶片可直接寄往邮局</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {relay.memories.map((frame, index) => (
                  <button
                    key={`${frame.act}-${frame.title}-${index}`}
                    type="button"
                    onClick={() => {
                      onClose()
                      onSendToPost({
                        id: `memory-${index}-${frame.act}`,
                        sceneId: 'meadow',
                        sceneTitle: `序章 · ${frame.title}`,
                        city: '大草原',
                        mood: 'dusk',
                        image: frame.dataUrl,
                        note: frame.title,
                        interactions: 1,
                        createdAt: Date.now(),
                        promiseQuote: relay.promise ?? frame.title,
                      })
                    }}
                    className="group overflow-hidden rounded-xl border border-white/14 bg-black/40 text-left transition hover:border-signal/55"
                  >
                    <div className="relative aspect-video overflow-hidden">
                      <img
                        src={frame.dataUrl}
                        alt={frame.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        draggable={false}
                      />
                      <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/65 px-2 py-0.5 font-serif text-[10px] text-signal opacity-0 transition group-hover:opacity-100">
                        寄往邮局 ›
                      </span>
                    </div>
                    <div className="px-2.5 py-1.5 font-serif text-[11px] text-white/75 truncate">
                      {frame.act} · {frame.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
