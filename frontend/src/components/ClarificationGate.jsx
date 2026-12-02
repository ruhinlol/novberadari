import { useState } from 'react'
import { ShieldQuestion, Star, Check, CornerDownLeft, Loader2, AlertCircle } from 'lucide-react'
import { Button } from './ui'

// Deliberate safety gate shown when Agent 2 needs a missing detail before locking the report.
export default function ClarificationGate({ questions, onSubmit, loading }) {
  const [answers, setAnswers] = useState({})
  const setAnswer = (machine, value) => setAnswers((a) => ({ ...a, [machine]: value }))
  const allAnswered = questions.every((q) => (answers[q.machine] || '').trim())

  return (
    <div className="flex h-full min-h-0 items-center justify-center">
      <div className="panel flex max-h-full w-full max-w-2xl min-h-0 flex-col border-warn/40 p-6 shadow-[0_0_28px_-10px_rgba(246,181,60,0.35)]">
        <div className="mb-4 flex shrink-0 items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-warn/45 bg-warn/10">
            <ShieldQuestion size={19} className="text-warn" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-fg">Aydınlaşdırma qapısı</h2>
            <p className="mt-0.5 text-xs text-warn">Hesabat kilidlənmədən əvvəl çatışmayan detal təsdiqlənməlidir</p>
          </div>
        </div>

        <p className="mb-4 flex shrink-0 items-start gap-2 rounded-lg border border-warn/25 bg-warn/5 p-3 text-xs leading-relaxed text-muted">
          <AlertCircle size={15} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
          <span>Bu detal olmadan ehtiyat hissə təchizatı planlana bilməz və risk növbələr arasında itə bilər. Zəhmət olmasa təsdiqləyin.</span>
        </p>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          {questions.map((q) => (
            <fieldset key={q.machine} className="panel-inset p-4">
              <legend className="px-1 text-sm font-semibold text-fg">
                <span className="mono text-warn">{q.machine}</span> — {q.question}
              </legend>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`${q.machine} üçün sürətli cavablar`}>
                {q.chips.map((chip, idx) => {
                  const selected = answers[q.machine] === chip
                  const recommended = idx === 0
                  return (
                    <button key={chip} onClick={() => setAnswer(q.machine, chip)} aria-pressed={selected}
                      className={`focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-all ${
                        selected ? 'border-active bg-active/15 text-active'
                          : recommended ? 'border-success/40 bg-success/5 text-fg hover:border-success'
                          : 'border-line bg-surface-3 text-muted hover:border-line-strong hover:text-fg'
                      }`}>
                      {selected ? <Check size={13} /> : recommended ? <Star size={12} className="text-success" /> : null}
                      {chip}
                      {recommended && !selected && <span className="text-[10px] font-semibold text-success">Tövsiyə</span>}
                    </button>
                  )
                })}
              </div>
              <div className="relative mt-3">
                <input value={answers[q.machine] || ''} onChange={(e) => setAnswer(q.machine, e.target.value)}
                  placeholder="və ya öz cavabınızı yazın…" className="ctrl focus-ring w-full pr-10" aria-label={`${q.machine} üçün fərdi cavab`} />
                <CornerDownLeft size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
              </div>
            </fieldset>
          ))}
        </div>

        <Button variant="warn" onClick={() => onSubmit(answers)} disabled={!allAnswered || loading}
          icon={loading ? Loader2 : Check} className={`mt-4 w-full shrink-0 ${loading ? '[&_svg]:animate-spin' : ''}`}>
          {loading ? 'Yenidən analiz edilir…' : 'Cavabla və Hesabatı Kilidlə'}
        </Button>
      </div>
    </div>
  )
}
