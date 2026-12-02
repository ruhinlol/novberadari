import { useState } from 'react'

// Inline gate shown when Agent 2 needs a missing detail before locking the report.
export default function ClarificationGate({ questions, onSubmit, loading }) {
  const [answers, setAnswers] = useState({})

  const setAnswer = (machine, value) =>
    setAnswers((a) => ({ ...a, [machine]: value }))

  const allAnswered = questions.every((q) => (answers[q.machine] || '').trim())

  return (
    <section className="rounded-2xl border-2 border-warn/60 bg-warn/5 p-5 shadow-[0_0_24px_rgba(250,204,21,0.15)]">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warn/20 font-bold text-warn">?</span>
        <h2 className="text-lg font-bold text-warn">Aydınlaşdırma Lazımdır</h2>
      </div>
      <p className="mb-4 text-sm text-mutedfg">
        Agent hesabatı kilidləməzdən əvvəl çatışmayan detalları soruşur:
      </p>

      <div className="space-y-4">
        {questions.map((q) => (
          <div key={q.machine} className="rounded-xl border border-line bg-surface p-4">
            <p className="mb-3 font-semibold">
              <span className="font-mono text-warn">{q.machine}</span> — {q.question}
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              {q.chips.map((chip) => (
                <button
                  key={chip}
                  onClick={() => setAnswer(q.machine, chip)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                    answers[q.machine] === chip
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-line bg-muted text-fg hover:border-accent'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
            <input
              value={answers[q.machine] || ''}
              onChange={(e) => setAnswer(q.machine, e.target.value)}
              placeholder="və ya öz cavabınızı yazın…"
              className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
        ))}
      </div>

      <button
        onClick={() => onSubmit(answers)}
        disabled={!allAnswered || loading}
        className="mt-4 w-full cursor-pointer rounded-xl bg-warn py-3 font-extrabold text-bg transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Yenidən analiz edilir…' : 'Cavabla və Hesabatı Kilidlə'}
      </button>
    </section>
  )
}
