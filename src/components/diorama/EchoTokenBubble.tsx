import { useEffect, useRef } from 'react'
import { formatEchoTokenTime, type EchoTokenPayload } from '../../scenes/diorama/echoTokens'

interface EchoTokenBubbleProps {
  token: EchoTokenPayload
  onClose: () => void
}

export function EchoTokenBubble({ token, onClose }: EchoTokenBubbleProps) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const timer = window.setTimeout(() => onCloseRef.current(), 8000)
    return () => window.clearTimeout(timer)
  }, [token.id])

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+8.5rem)] z-[45] flex justify-center">
      <div className="cinema-surface animate-fade-up pointer-events-auto flex max-w-[460px] items-start gap-3 rounded-2xl border-signal/30 px-4 py-3">
        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-signal/50 bg-signal/15 text-[12px] text-signal">
          ✉
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[9.5px] tracking-[0.16em] text-signal/75">
            旅人的回声 · {formatEchoTokenTime(token.createdAt)}
          </div>
          <p className="mt-1 font-serif text-[13px] leading-[1.75] text-[#fff8ee]">
            {token.message}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="收起回声"
          className="shrink-0 rounded-full px-1.5 py-0.5 font-serif text-[13px] text-white/45 transition hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  )
}
