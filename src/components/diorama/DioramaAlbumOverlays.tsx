import { useEffect, useRef } from 'react'
import type { AlbumEntry, DioramaSceneId } from '../../services/albumStorage'
import type { DioramaSceneMeta } from '../../scenes/diorama/types'
import { pushModal } from '../../utils/modalStack'
import type { MemoryFrame } from '../../utils/memoryStripExport'
import { formatStamp, moodBadgeLabel } from './albumFormat'

const QUICK_NOTES = [
  '替不能再来地面的人，把这一刻的奇境灯火存进纪念册。',
  '北半球正降温时，我在南半球替你收下了 28°C 的海豚与白帆。',
  '今晚的流星与极光很亮，走过这里时想起草原上那句约定。',
  '风声、翻书声和波光都很轻，留作下一次重逢时的凭据。',
]

export type DioramaAlbumCategory = 'all' | 'diorama' | 'meadow' | 'postcard'

interface DioramaPhotoComposerProps {
  shot: string
  city: string
  title: string
  stampTitle: string
  loreNote: string
  stampUnlocked: boolean
  draftNote: string
  canSendToPost: boolean
  onDraftNoteChange: (note: string) => void
  onClose: () => void
  onSave: (sendToPost: boolean) => void
}

export function DioramaPhotoComposer({
  shot,
  city,
  title,
  stampTitle,
  loreNote,
  stampUnlocked,
  draftNote,
  canSendToPost,
  onDraftNoteChange,
  onClose,
  onSave,
}: DioramaPhotoComposerProps) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    return pushModal('diorama-photo-composer', () => onCloseRef.current())
  }, [])

  return (
    <dialog
      open
      aria-modal="true"
      aria-label="写下纪念册留言"
      className="fixed inset-0 z-[75] m-0 flex h-dvh max-h-none w-screen max-w-none items-center justify-center border-0 bg-[#030712]/72 px-4 py-6 backdrop-blur-sm"
    >
      <div className="cinema-surface animate-fade-up no-scrollbar max-h-[90dvh] w-full max-w-[540px] overflow-y-auto rounded-[26px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="hud-label text-signal/85">CAPTURED FRAME · {city}</span>
              {stampUnlocked && (
                <span className="shrink-0 whitespace-nowrap rounded-full bg-signal/20 px-2 py-0.5 font-serif text-[10px] text-signal">
                  含「{stampTitle}」
                </span>
              )}
            </div>
            <h2 className="mt-1 font-serif text-[19px] font-normal tracking-[0.06em] text-[#fff8ee]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 whitespace-nowrap rounded-full border border-white/14 px-3 py-1 font-serif text-[11.5px] text-white/70 transition hover:border-signal/50 hover:text-signal"
          >
            重拍
          </button>
        </div>

        <div className="mt-3.5 overflow-hidden rounded-2xl border border-white/14 bg-black/40">
          <img src={shot} alt={title} className="aspect-video w-full object-cover" />
        </div>

        <label className="mt-4 block">
          <span className="font-serif text-[12.5px] tracking-[0.06em] text-signal/90">
            写一句留在纪念册里的留言
          </span>
          <textarea
            value={draftNote}
            onChange={(event) => onDraftNoteChange(event.target.value)}
            rows={3}
            maxLength={140}
            placeholder={loreNote}
            className="mt-2 w-full resize-none rounded-2xl border border-white/14 bg-[#070e1f]/75 px-3.5 py-2.5 font-serif text-[13px] leading-[1.75] text-[#fff8ee] outline-none placeholder:text-white/35 focus:border-signal/60"
          />
        </label>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {QUICK_NOTES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onDraftNoteChange(preset)}
              className="rounded-full border border-white/12 bg-white/[0.03] px-2.5 py-1 font-serif text-[11px] text-white/68 transition hover:border-signal/45 hover:text-signal"
            >
              {preset.slice(0, 14)}…
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">
            取消
          </button>
          <button type="button" onClick={() => onSave(false)} className="btn-ghost border-signal/45 text-signal">
            仅存纪念册
          </button>
          {canSendToPost && (
            <button type="button" onClick={() => onSave(true)} className="btn-primary">
              存入并去寄视野 ✉
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

interface DioramaAlbumOverlayProps {
  open: boolean
  immersive: boolean
  scenes: readonly DioramaSceneMeta[]
  album: AlbumEntry[]
  filteredAlbum: AlbumEntry[]
  stamps: DioramaSceneId[]
  albumCategory: DioramaAlbumCategory
  memories: MemoryFrame[]
  editingId: string | null
  editingNote: string
  exportingId: string | null
  canSendToPost: boolean
  onClose: () => void
  onCategoryChange: (category: DioramaAlbumCategory) => void
  onSelectScene: (sceneId: DioramaSceneId) => void
  onEditingNoteChange: (note: string) => void
  onStartEdit: (entry: AlbumEntry) => void
  onCancelEdit: () => void
  onSaveEdit: (id: string) => void
  onSendToPost: (entry: AlbumEntry) => void
  onExport: (entry: AlbumEntry) => void
  onDelete: (id: string) => void
}

export function DioramaAlbumOverlay({
  open,
  immersive,
  scenes,
  album,
  filteredAlbum,
  stamps,
  albumCategory,
  memories,
  editingId,
  editingNote,
  exportingId,
  canSendToPost,
  onClose,
  onCategoryChange,
  onSelectScene,
  onEditingNoteChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onSendToPost,
  onExport,
  onDelete,
}: DioramaAlbumOverlayProps) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    return pushModal('diorama-album', () => onCloseRef.current())
  }, [open])

  if (!open) return null

  return (
    <dialog
      open
      aria-modal="true"
      aria-label="风信纪念册"
      className={`fixed inset-0 z-[75] m-0 flex h-dvh max-h-none w-screen max-w-none border-0 bg-transparent px-4 py-6 ${
        immersive ? 'items-stretch justify-end p-0 sm:p-3' : 'items-center justify-center'
      }`}
    >
      <button
        type="button"
        aria-label="关闭纪念册"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-[#030712]/74 backdrop-blur-sm"
      />
      <div
        className={`cinema-surface animate-fade-up no-scrollbar relative z-10 overflow-y-auto ${
          immersive
            ? 'h-full max-h-none w-full max-w-[520px] rounded-none border-l border-signal/25 p-5 sm:rounded-[28px] sm:p-7'
            : 'max-h-[88dvh] w-full max-w-[840px] rounded-[28px] p-5 sm:p-7'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="cinema-gem h-2 w-2 bg-signal shadow-[0_0_10px_rgba(242,194,139,0.9)]" />
              <span className="hud-label text-signal/85">KEEPSAKE ALBUM · 风信奇境馆纪念册</span>
            </div>
            <h2 className="mt-1.5 font-serif text-[22px] font-normal tracking-[0.08em] text-[#fff8ee]">
              {scenes.length} 座奇境印记与立体留影 ({album.length})
            </h2>
            <p className="mt-1 font-serif text-[12px] text-white/58">
              点亮每座可漫步 3D 奇境的全部机关即可收集专属印记，导出含金漆封印的高清纪念页。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/14 bg-white/[0.05] px-3.5 py-1.5 font-serif text-[12px] text-white/75 transition hover:border-signal/55 hover:text-signal"
          >
            收起 ×
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {scenes.map((scene) => {
            const earned = stamps.includes(scene.id)
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  onSelectScene(scene.id)
                  onClose()
                }}
                className={`rounded-2xl border p-3 text-left transition ${
                  earned
                    ? 'border-signal/40 bg-signal/[0.08] hover:border-signal/65'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/25'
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
                  {earned ? `◆ ${scene.stampTitle}` : '待唤醒 3 处机关'}
                </div>
              </button>
            )
          })}
        </div>

        <div className="cinema-rule my-4" />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: `全部 (${album.length})` },
              {
                id: 'diorama',
                label: `沉浸奇境 (${album.filter((entry) => entry.sceneId !== 'meadow' && entry.sceneId !== 'postcard').length})`,
              },
              {
                id: 'meadow',
                label: `序章草原 (${album.filter((entry) => entry.sceneId === 'meadow').length})`,
              },
              {
                id: 'postcard',
                label: `漂流明信片 (${album.filter((entry) => entry.sceneId === 'postcard').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onCategoryChange(tab.id as DioramaAlbumCategory)}
                className={`rounded-full px-3 py-1 font-serif text-[11.5px] transition ${
                  albumCategory === tab.id
                    ? 'bg-signal font-medium text-[#170f07]'
                    : 'border border-white/12 text-white/70 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10.5px] text-white/48">
            STAMPS {stamps.length}/{scenes.length}
          </span>
        </div>

        {filteredAlbum.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
            <p className="font-serif text-[15px] text-[#fff8ee]/88">
              {album.length === 0 ? '纪念册还空着' : '当前分类暂无留影'}
            </p>
            <p className="mt-2 font-serif text-[12.5px] leading-[1.8] text-white/55">
              在沉浸奇境中按提示唤醒三项互动机关，再用取景摄影条调整焦距与底片色调拍下纪念吧。
            </p>
            <button type="button" onClick={onClose} className="btn-primary mt-5">
              回去拍摄立体奇境
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredAlbum.map((entry) => {
              const isEditing = editingId === entry.id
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
                          onChange={(event) => onEditingNoteChange(event.target.value)}
                          rows={2}
                          maxLength={140}
                          className="w-full resize-none rounded-xl border border-signal/45 bg-[#070e1f]/80 px-2.5 py-1.5 font-serif text-[12.5px] text-[#fff8ee] outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={onCancelEdit}
                            className="rounded-full border border-white/14 px-2.5 py-1 font-serif text-[11px] text-white/65"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveEdit(entry.id)}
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
                        onClick={() => onExport(entry)}
                        disabled={exportingId === entry.id}
                        className="rounded-full border border-signal/40 bg-signal/12 px-2.5 py-1 font-serif text-[11px] text-signal transition hover:bg-signal/22"
                      >
                        {exportingId === entry.id ? '导出中…' : '保存 PNG'}
                      </button>
                      {canSendToPost && (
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
                      )}
                      <button
                        type="button"
                        onClick={() => onStartEdit(entry)}
                        className="rounded-full border border-white/12 px-2.5 py-1 font-serif text-[11px] text-white/65 transition hover:text-white"
                      >
                        改留言
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(entry.id)}
                        className="ml-auto rounded-full px-2 py-1 font-serif text-[11px] text-white/45 transition hover:text-ember"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {memories.length > 0 && (
          <>
            <div className="cinema-rule-cool my-5" />
            <div>
              <h3 className="font-serif text-[13px] tracking-[0.1em] text-signal/88">
                序章 · 草原实拍胶片 ({memories.length} 帧)
              </h3>
              <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {memories.map((frame) => (
                  <div
                    key={`${frame.act}-${frame.title}`}
                    className="overflow-hidden rounded-lg border border-white/14 bg-black/40"
                    title={`${frame.act} · ${frame.title}`}
                  >
                    <img src={frame.dataUrl} alt={frame.title} className="aspect-video w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
