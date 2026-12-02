import { useEffect, useState } from 'react'
import * as api from './api'
import InputPanel from './components/InputPanel'
import AgentTrace from './components/AgentTrace'
import ClarificationGate from './components/ClarificationGate'
import PriorityDashboard from './components/PriorityDashboard'
import HandoverPreview from './components/HandoverPreview'
import HistoryViewer from './components/HistoryViewer'

export default function App() {
  const [presets, setPresets] = useState([])
  const [history, setHistory] = useState(null)

  const [operator, setOperator] = useState('')
  const [shift, setShift] = useState('')
  const [note, setNote] = useState('')

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [incoming, setIncoming] = useState('')
  const [confirmed, setConfirmed] = useState(null)

  const loadHistory = () => api.getHistory().then(setHistory).catch(() => {})

  useEffect(() => {
    api.getPresets().then((d) => setPresets(d.presets || [])).catch(() => {})
    loadHistory()
  }, [])

  const runAnalyze = async (clarifications) => {
    setLoading(true)
    setError('')
    setConfirmed(null)
    try {
      const res = await api.analyze({
        raw_note: note,
        operator_name: operator,
        shift_name: shift,
        clarifications: clarifications || null,
      })
      setResult(res)
    } catch (e) {
      setError('Backend ilə əlaqə yoxdur. Backend işləyirmi? (port 8080)')
    } finally {
      setLoading(false)
    }
  }

  const signOff = async () => {
    if (!result) return
    setLoading(true)
    try {
      const res = await api.confirm({
        shift_name: shift,
        operator_name: incoming || 'Qəbul edən operator',
        operator_out: operator,
        priority_cards: result.priority_cards,
        maintenance_tickets: result.maintenance_tickets,
        handover_document_md: result.handover_document_md,
      })
      setConfirmed(res)
      await loadHistory()
    } catch {
      setError('Təsdiq zamanı xəta baş verdi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-xl shadow-glow">📡</span>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                Növbə<span className="text-accent">Radarı</span>
              </h1>
              <p className="text-xs text-mutedfg">Növbə dəyişəndə heç bir məlumat itmir · AzPolimer Xətt №2</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-xs text-mutedfg sm:flex">
            <span className="rounded-full border border-line px-3 py-1 font-semibold">Challenge 01</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
          {/* Left column: input + trace + clarification + dashboard */}
          <div className="space-y-6">
            <InputPanel
              presets={presets}
              operator={operator}
              setOperator={setOperator}
              shift={shift}
              setShift={setShift}
              note={note}
              setNote={setNote}
              onAnalyze={() => runAnalyze(null)}
              loading={loading}
            />

            {error && (
              <div className="rounded-xl border border-danger/50 bg-danger/10 p-4 text-sm font-semibold text-danger">
                {error}
              </div>
            )}

            {result && <AgentTrace trace={result.agent_trace} mode={result.mode} />}

            {result?.needs_clarification && (
              <ClarificationGate
                questions={result.clarifying_questions}
                onSubmit={(answers) => runAnalyze(answers)}
                loading={loading}
              />
            )}

            {result && !result.needs_clarification && (
              <>
                <PriorityDashboard
                  cards={result.priority_cards}
                  tickets={result.maintenance_tickets}
                />

                {/* Sign-off (Human-in-the-Loop) */}
                <section className="rounded-2xl border border-line bg-surface p-5">
                  <h2 className="mb-3 text-lg font-bold">✍️ Növbəni Qəbul Et</h2>
                  {confirmed ? (
                    <div className="rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm font-semibold text-accent">
                      ✓ {confirmed.shift_name} təsdiqləndi və yaddaşa yazıldı. Ümumi növbə: {confirmed.total_shifts}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <input
                        value={incoming}
                        onChange={(e) => setIncoming(e.target.value)}
                        placeholder="Qəbul edən operator adı"
                        className="flex-1 rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                      <button
                        onClick={signOff}
                        disabled={loading}
                        className="cursor-pointer rounded-xl bg-accent px-5 py-2.5 text-sm font-extrabold text-bg shadow-glow transition-transform hover:scale-[1.01] disabled:opacity-50"
                      >
                        Kritik riskləri gördüm — Növbəni Qəbul Edirəm
                      </button>
                    </div>
                  )}
                </section>

                <HandoverPreview md={result.handover_document_md} />
              </>
            )}
          </div>

          {/* Right column: history memory */}
          <div className="space-y-6">
            <HistoryViewer history={history} highlight={confirmed?.shift_name} />
          </div>
        </div>
      </main>
    </div>
  )
}
