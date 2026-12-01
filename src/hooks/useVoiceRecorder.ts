import { useCallback, useEffect, useRef, useState } from 'react'

interface UseVoiceRecorderOptions {
  maxSeconds?: number
  onRecorded?: (url: string, seconds: number) => void
  onStopVoice?: () => void
  onToast?: (message: string) => void
}

export function useVoiceRecorder({
  maxSeconds = 10,
  onRecorded,
  onStopVoice,
  onToast,
}: UseVoiceRecorderOptions) {
  const [voice, setVoice] = useState<string | null>(null)
  const [voiceSeconds, setVoiceSeconds] = useState(0)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(maxSeconds)
  const [recordError, setRecordError] = useState<string | null>(null)

  const recorderRef = useRef<{
    recorder: MediaRecorder
    stream: MediaStream
    interval: number
  } | null>(null)
  const mountedRef = useRef(true)
  const callbacksRef = useRef({ onRecorded, onStopVoice, onToast })

  useEffect(() => {
    callbacksRef.current = { onRecorded, onStopVoice, onToast }
  })

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const active = recorderRef.current
      if (!active) return
      window.clearInterval(active.interval)
      active.recorder.ondataavailable = null
      active.recorder.onstop = null
      try {
        if (active.recorder.state !== 'inactive') active.recorder.stop()
      } catch {
        /* ignore */
      }
      active.stream.getTracks().forEach((track) => track.stop())
      recorderRef.current = null
    }
  }, [])

  const stopRecording = useCallback(() => {
    const active = recorderRef.current
    if (!active) return
    window.clearInterval(active.interval)
    try {
      if (active.recorder.state !== 'inactive') active.recorder.stop()
    } catch {
      /* ignore */
    }
  }, [])

  const startRecording = useCallback(async () => {
    if (recording) return
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      const message = '当前浏览器不支持现场录音，其他功能不受影响'
      setRecordError(message)
      callbacksRef.current.onToast?.(message)
      return
    }
    setRecordError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
      const mimeType = candidates.find((item) => MediaRecorder.isTypeSupported(item))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks: Blob[] = []
      const startedAt = performance.now()

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop())
        const active = recorderRef.current
        if (active) window.clearInterval(active.interval)
        recorderRef.current = null
        if (!mountedRef.current) return
        setRecording(false)
        setRecordSeconds(maxSeconds)
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
        if (!blob.size) {
          setRecordError('没有捕捉到声音，其他功能不受影响')
          return
        }
        const reader = new FileReader()
        reader.onload = () => {
          if (!mountedRef.current) return
          const url = String(reader.result ?? '')
          if (!url) return
          const duration = Math.min(maxSeconds, (performance.now() - startedAt) / 1000)
          setVoice(url)
          setVoiceSeconds(duration)
          callbacksRef.current.onRecorded?.(url, duration)
          callbacksRef.current.onToast?.('10 秒现场原声已录好')
        }
        reader.readAsDataURL(blob)
      }
      recorder.start()
      setRecording(true)
      setRecordSeconds(maxSeconds)
      const interval = window.setInterval(() => {
        const remaining = Math.max(0, maxSeconds - Math.floor((performance.now() - startedAt) / 1000))
        if (mountedRef.current) {
          setRecordSeconds(remaining)
        }
        if (remaining <= 0) {
          window.clearInterval(interval)
          const active = recorderRef.current
          if (active) {
            try {
              if (active.recorder.state !== 'inactive') active.recorder.stop()
            } catch {
              /* ignore */
            }
          }
        }
      }, 200)
      recorderRef.current = { recorder, stream, interval }
    } catch (error) {
      if (!mountedRef.current) return
      const denied =
        error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      const message = denied ? '未获得麦克风权限，已跳过录音' : '无法启动麦克风，已跳过录音'
      setRecordError(message)
      callbacksRef.current.onToast?.(message)
    }
  }, [maxSeconds, recording])

  const removeVoice = useCallback(() => {
    callbacksRef.current.onStopVoice?.()
    setVoice(null)
    setVoiceSeconds(0)
  }, [])

  return {
    voice,
    setVoice,
    voiceSeconds,
    setVoiceSeconds,
    recording,
    recordSeconds,
    recordError,
    startRecording,
    stopRecording,
    removeVoice,
  }
}
