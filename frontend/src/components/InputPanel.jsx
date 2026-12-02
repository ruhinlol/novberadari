import { useEffect, useRef, useState } from 'react'
import { PenLine, Mic, Square, Zap, CheckCircle2, ArrowRight, AudioLines, Keyboard, Info } from 'lucide-react'
import { Panel, SectionHeader, Button } from './ui'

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

const PRESET_ICON = { main_demo: Zap, clean_shift: CheckCircle2 }

// Backend-supplied labels may carry emoji (⚡/✅); strip them — lucide icons carry the meaning.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}]/gu
const clean = (s) => (s || '').replace(EMOJI, '').trim()

export default function InputPanel({
  presets, operator, setOperator, shift, setShift, note, setNote, onAnalyze, loading,
}) {
  const [source, setSource] = useState(null) // 'speech' | 'typed' | 'preset'
  const { listening, supported, toggle } = useSpeech((t) => {
    setNote(t)
    setSource('speech')
  })

  const applyPreset = (p) => {
    setNote(p.raw_note)
    setOperator(p.operator_name)
    setShift(p.shift_name)
    setSource('preset')
  }

  const empty = !note.trim()

  return (
    <Panel className="p-6 animate-fade-up">
      <SectionHeader
        step={1}
        icon={PenLine}
        title="Məlumatın daxil edilməsi"
        subtitle="Növbə təhvili qeydini yazın və ya səslə diktə edin"
        tone="active"
      />

      {/* Operator + shift meta */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Təhvil verən operator</span>
          <input value={operator} onChange={(e) => setOperator(e.target.value)}
            placeholder="Ad, Soyad" className="ctrl focus-ring w-full" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Növbə</span>
          <input value={shift} onChange={(e) => setShift(e.target.value)}
            placeholder="Növbə #104" className="ctrl focus-ring mono w-full" />
        </label>
      </div>

      {/* Preset pills */}
      <div className="mb-4">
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

      {/* Textarea + mic */}
      <div className="relative">
        <textarea
          value={note}
          onChange={(e) => { setNote(e.target.value); setSource('typed') }}
          rows={6}
          placeholder="Növbə ərzində baş verənləri qeyd edin — nasazlıqlar, müvəqqəti düzəlişlər, gözləyən sifarişlər…"
          className="ctrl focus-ring w-full resize-none pb-14 leading-relaxed"
          aria-label="Növbə təhvili qeydi"
        />

        {/* Live waveform while recording */}
        {listening && (
          <div className="pointer-events-none absolute bottom-4 left-4 flex items-end gap-[3px]" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span key={i} className="w-[3px] origin-bottom rounded-full bg-critical animate-wave"
                style={{ height: 18, animationDelay: `${i * 90}ms` }} />
            ))}
          </div>
        )}

        <button onClick={toggle} disabled={!supported}
          aria-label={listening ? 'Səs yazısını dayandır' : 'Səslə diktə et (az-AZ)'}
          title={supported ? 'Səslə diktə (az-AZ)' : 'Bu brauzer səs tanımanı dəstəkləmir'}
          className={`focus-ring absolute bottom-3.5 right-3.5 inline-flex h-11 w-11 items-center justify-center rounded-full border transition-all ${
            listening
              ? 'border-critical bg-critical/15 text-critical animate-pulse-critical'
              : 'border-line bg-surface-3 text-muted hover:border-active/50 hover:text-active disabled:opacity-40'
          }`}>
          {listening ? <Square size={16} fill="currentColor" /> : <Mic size={18} />}
        </button>
      </div>

      {/* Status row: source + listening + validation */}
      <div className="mt-2.5 flex min-h-[20px] items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-muted">
          {listening ? (
            <><AudioLines size={13} className="text-critical" /> <span className="text-critical">Dinlənilir — danışın</span></>
          ) : source === 'speech' ? (
            <><AudioLines size={13} className="text-active" /> Mənbə: səsli diktə</>
          ) : source === 'preset' ? (
            <><Zap size={13} className="text-active" /> Mənbə: hazır ssenari</>
          ) : source === 'typed' ? (
            <><Keyboard size={13} className="text-active" /> Mənbə: mətn daxiletmə</>
          ) : (
            <><Info size={13} /> Qeyd gözlənilir</>
          )}
        </span>
        {empty && <span className="text-faint">Analiz üçün qeyd tələb olunur</span>}
      </div>

      <Button onClick={onAnalyze} disabled={loading || empty} icon={Zap} iconRight={ArrowRight}
        className="mt-4 w-full py-3 text-base">
        {loading ? 'Analiz edilir…' : 'Analiz Et'}
      </Button>
    </Panel>
  )
}
