import { useEffect, useRef, useState } from 'react'

// Live Azerbaijani voice capture via Web Speech API (az-AZ).
function useSpeech(onText) {
  const recRef = useRef(null)
  const [listening, setListening] = useState(false)
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setSupported(false)
      return
    }
    const rec = new SR()
    rec.lang = 'az-AZ'
    rec.interimResults = true
    rec.continuous = true
    let final = ''
    rec.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) final += t + ' '
        else interim += t
      }
      onText((final + interim).trim())
    }
    rec.onend = () => setListening(false)
    recRef.current = rec
    return () => rec.stop()
  }, [onText])

  const toggle = () => {
    const rec = recRef.current
    if (!rec) return
    if (listening) {
      rec.stop()
      setListening(false)
    } else {
      try {
        rec.start()
        setListening(true)
      } catch {
        /* already started */
      }
    }
  }
  return { listening, supported, toggle }
}

export default function InputPanel({
  presets,
  operator,
  setOperator,
  shift,
  setShift,
  note,
  setNote,
  onAnalyze,
  loading,
}) {
  const { listening, supported, toggle } = useSpeech(setNote)

  const applyPreset = (p) => {
    setNote(p.raw_note)
    setOperator(p.operator_name)
    setShift(p.shift_name)
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 font-bold text-accent">1</span>
        <h2 className="text-lg font-bold">Giriş · Növbə Qeydi</h2>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3">
        <input
          value={operator}
          onChange={(e) => setOperator(e.target.value)}
          placeholder="Təhvil verən operator"
          className="rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          value={shift}
          onChange={(e) => setShift(e.target.value)}
          placeholder="Növbə adı (məs. Növbə #104)"
          className="rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {presets.map((p) => (
          <button
            key={p.id}
            onClick={() => applyPreset(p)}
            title={p.description}
            className="cursor-pointer rounded-lg border border-line bg-muted px-3 py-2 text-sm font-semibold text-fg transition-colors hover:border-accent hover:text-accent"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={6}
          placeholder="Növbə ərzində baş verənləri yazın və ya mikrofonla danışın (az-AZ)…"
          className="w-full resize-none rounded-xl border border-line bg-bg p-3 text-sm leading-relaxed outline-none focus:border-accent"
        />
        <button
          onClick={toggle}
          disabled={!supported}
          title={supported ? 'Səslə yaz (az-AZ)' : 'Bu brauzer səsi dəstəkləmir'}
          className={`absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
            listening
              ? 'border-danger bg-danger/20 text-danger pulse-red'
              : 'border-line bg-muted text-mutedfg hover:text-fg disabled:opacity-40'
          }`}
        >
          <MicIcon />
        </button>
      </div>
      {listening && (
        <p className="mt-2 text-xs font-semibold text-danger">● Dinlənilir… (az-AZ)</p>
      )}

      <button
        onClick={onAnalyze}
        disabled={loading || !note.trim()}
        className="mt-4 w-full cursor-pointer rounded-xl bg-accent py-3 text-base font-extrabold text-bg shadow-glow transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Analiz edilir…' : '⚡ Analiz Et'}
      </button>
    </section>
  )
}

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  )
}
