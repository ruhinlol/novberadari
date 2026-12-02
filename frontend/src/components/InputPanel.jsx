import { useEffect, useRef, useState } from 'react'
import { PenLine, Mic, Square, Zap, CheckCircle2, ArrowRight, AudioLines, Keyboard, Info, Loader2 } from 'lucide-react'
import { Panel, SectionHeader, Button } from './ui'
import { transcribeAudio } from '../api'

const PRESET_ICON = { main_demo: Zap, clean_shift: CheckCircle2 }

// Backend-supplied labels may carry emoji (⚡/✅); strip them — lucide icons carry the meaning.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}]/gu
const clean = (s) => (s || '').replace(EMOJI, '').trim()

export default function InputPanel({
  presets, operator, setOperator, shift, setShift, note, setNote, onAnalyze, loading,
}) {
  const [source, setSource] = useState(null) // 'speech' | 'typed' | 'preset'
  const [recording, setRecording] = useState(false)
  const [requestingMic, setRequestingMic] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [micError, setMicError] = useState('')
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const startedAtRef = useRef(0)

  useEffect(() => {
    if (!recording) return undefined
    const timer = window.setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000))
    }, 250)
    return () => window.clearInterval(timer)
  }, [recording])

  useEffect(() => () => {
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop()
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop()
      return
    }
    if (requestingMic || transcribing) return
    setMicError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Bu brauzerdə mikrofon yazısı dəstəklənmir.')
      return
    }

    setRequestingMic(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const supportedTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported?.(type))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      recorderRef.current = recorder
      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunksRef.current.push(event.data)
      }
      recorder.onerror = () => {
        setMicError('Səs yazısı zamanı xəta baş verdi. Yenidən cəhd edin.')
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        setRecording(false)
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        chunksRef.current = []
        if (!blob.size) {
          setMicError('Səs yazısı boşdur. Mikrofonla danışıb yenidən cəhd edin.')
          return
        }

        setTranscribing(true)
        setMicError('')
        try {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => reject(new Error('AudioReadError'))
            reader.readAsDataURL(blob)
          })
          const audioBase64 = String(dataUrl).split(',', 2)[1]
          if (!audioBase64) throw new Error('EmptyAudioError')
          const result = await transcribeAudio(audioBase64, blob.type || recorder.mimeType || 'audio/webm')
          const transcript = (result.text || '').trim()
          if (!transcript) throw new Error('EmptyTranscriptError')
          setNote((current) => current.trim() ? `${current.trim()}\n${transcript}` : transcript)
          setSource('speech')
        } catch {
          setMicError('Səs mətnə çevrilmədi. Bir az sonra yenidən cəhd edin.')
        } finally {
          setTranscribing(false)
        }
      }
      startedAtRef.current = Date.now()
      setRecordingSeconds(0)
      recorder.start(250)
      setRecording(true)
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      const denied = ['NotAllowedError', 'SecurityError'].includes(error?.name)
      const unavailable = error?.name === 'NotFoundError'
      setMicError(denied
        ? 'Mikrofona icazə verilmədi. Brauzer icazələrindən mikrofonu aktiv edin.'
        : unavailable ? 'Mikrofon tapılmadı. Mikrofonu qoşub yenidən cəhd edin.'
          : 'Mikrofon açıla bilmədi. Yenidən cəhd edin.')
    } finally {
      setRequestingMic(false)
    }
  }

  const timerLabel = `${String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:${String(recordingSeconds % 60).padStart(2, '0')}`

  const applyPreset = (p) => {
    setNote(p.raw_note); setOperator(p.operator_name); setShift(p.shift_name); setSource('preset')
  }
  const empty = !note.trim()

  return (
    <Panel className="flex h-full min-h-0 flex-col p-6">
      <SectionHeader step={1} icon={PenLine} title="Məlumatın daxil edilməsi"
        subtitle="Növbə təhvili qeydini yazın və ya səslə diktə edin" tone="active" />

      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Təhvil verən operator</span>
          <input value={operator} onChange={(e) => setOperator(e.target.value)} placeholder="Ad, Soyad" className="ctrl focus-ring w-full" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Növbə</span>
          <input value={shift} onChange={(e) => setShift(e.target.value)} placeholder="Növbə #104" className="ctrl focus-ring mono w-full" />
        </label>
      </div>

      <div className="mb-3">
        <span className="mb-2 block text-xs font-medium text-muted">Hazır ssenarilər</span>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => {
            const Icon = PRESET_ICON[p.id] || Zap
            return (
              <button key={p.id} onClick={() => applyPreset(p)} title={p.description}
                className="focus-ring group inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-sm font-semibold text-fg transition-all hover:border-active/50 hover:bg-surface-3">
                <Icon size={15} className="text-active transition-transform group-hover:scale-110" aria-hidden="true" />
                {clean(p.label)}
              </button>
            )
          })}
        </div>
      </div>

      {/* Textarea fills remaining stage height */}
      <div className="relative min-h-0 flex-1">
        <textarea value={note} onChange={(e) => { setNote(e.target.value); setSource('typed'); setMicError('') }}
          placeholder="Növbə ərzində baş verənləri qeyd edin — nasazlıqlar, müvəqqəti düzəlişlər, gözləyən sifarişlər…"
          className="ctrl focus-ring h-full w-full resize-none pb-14 leading-relaxed" aria-label="Növbə təhvili qeydi" />

        {recording && (
          <div className="pointer-events-none absolute bottom-4 left-4 flex items-end gap-[3px]" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span key={i} className="w-[3px] origin-bottom rounded-full bg-critical animate-wave" style={{ height: 18, animationDelay: `${i * 90}ms` }} />
            ))}
          </div>
        )}

        <button onClick={toggleRecording} disabled={requestingMic || transcribing}
          aria-label={recording ? 'Səs yazısını dayandır' : 'Mikrofonla səs yaz'}
          title={recording ? 'Səs yazısını dayandır' : 'Mikrofonla səs yaz'}
          className={`focus-ring absolute bottom-3.5 right-3.5 inline-flex h-11 w-11 items-center justify-center rounded-full border transition-all ${
            recording ? 'border-critical bg-critical/15 text-critical animate-pulse-critical'
              : 'border-line bg-surface-3 text-muted hover:border-active/50 hover:text-active disabled:opacity-40'
          }`}>
          {recording ? <Square size={16} fill="currentColor" />
            : transcribing ? <Loader2 size={18} className="animate-spin" /> : <Mic size={18} />}
        </button>
      </div>

      {micError && <p role="alert" className="mt-1 shrink-0 text-xs text-critical">{micError}</p>}
      <div className="mt-2.5 flex min-h-[20px] shrink-0 items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-muted">
          {recording ? (<><AudioLines size={13} className="text-critical" /> <span className="text-critical">Səs yazılır {timerLabel}...</span></>)
            : transcribing ? (<><Loader2 size={13} className="animate-spin text-active" /> <span className="text-active">Səs mətnə çevrilir...</span></>)
            : requestingMic ? (<><Mic size={13} className="text-active" /> <span className="text-active">Mikrofon icazəsi gözlənilir...</span></>)
            : source === 'speech' ? (<><AudioLines size={13} className="text-active" /> Mənbə: səsli diktə</>)
            : source === 'preset' ? (<><Zap size={13} className="text-active" /> Mənbə: hazır ssenari</>)
            : source === 'typed' ? (<><Keyboard size={13} className="text-active" /> Mənbə: mətn daxiletmə</>)
            : (<><Info size={13} /> Qeyd gözlənilir</>)}
        </span>
        {empty && <span className="text-faint">Analiz üçün qeyd tələb olunur</span>}
      </div>

      <Button onClick={onAnalyze} disabled={loading || empty} icon={Zap} iconRight={ArrowRight} className="mt-3 w-full shrink-0 py-3 text-base">
        {loading ? 'Analiz edilir…' : 'Analiz Et'}
      </Button>
    </Panel>
  )
}
