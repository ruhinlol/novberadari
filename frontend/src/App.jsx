import { useEffect, useMemo, useState } from 'react'
import {
  Radar, PenLine, ShieldQuestion, ShieldCheck, Radio, RefreshCw, Factory,
  CircleDot, Check, Loader2, UserCheck, AlertCircle, ArrowRight,
} from 'lucide-react'
import * as api from './api'
import InputPanel from './components/InputPanel'
import AgentTrace from './components/AgentTrace'
import ClarificationGate from './components/ClarificationGate'
import PriorityDashboard from './components/PriorityDashboard'
import HandoverPreview from './components/HandoverPreview'
import HistoryViewer from './components/HistoryViewer'
import { Panel } from './components/ui'

const STEPS = [
  { n: 1, label: 'Daxiletmə', icon: PenLine },
  { n: 2, label: 'İki-agent analizi', icon: Radar },
  { n: 3, label: 'Aydınlaşdırma', icon: ShieldQuestion },
  { n: 4, label: 'Prioritet və təsdiq', icon: ShieldCheck },
]

export default function App() {
  const [presets, setPresets] = useState([])
  const [history, setHistory] = useState(null)
  const [systemMode, setSystemMode] = useState(null)
  const [syncedAt, setSyncedAt] = useState('')

  const [operator, setOperator] = useState('')
  const [shift, setShift] = useState('')
  const [note, setNote] = useState('')

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [incoming, setIncoming] = useState('')
  const [confirmed, setConfirmed] = useState(null)

  const stamp = () => {
    const d = new Date()
    const p = (n) => String(n).padStart(2, '0')
    setSyncedAt(`${p(d.getHours())}:${p(d.getMinutes())}`)
  }
  const loadHistory = () => api.getHistory().then((h) => { setHistory(h); stamp() }).catch(() => {})

  useEffect(() => {
    api.getPresets().then((d) => setPresets(d.presets || [])).catch(() => {})
    api.getHealth().then((h) => setSystemMode(h.mode)).catch(() => setSystemMode(null))
    loadHistory()
  }, [])

  const runAnalyze = async (clarifications) => {
    setLoading(true); setError(''); setConfirmed(null)
    try {
      const res = await api.analyze({
        raw_note: note, operator_name: operator, shift_name: shift,
        clarifications: clarifications || null,
      })
      setResult(res)
      setSystemMode(res.mode)
    } catch {
      setError('Backend ilə əlaqə yoxdur. Backend işləyirmi? (port 5050)')
    } finally {
      setLoading(false)
    }
  }

  const signOff = async () => {
    if (!result) return
    setLoading(true)
    try {
      const res = await api.confirm({
        shift_name: shift, operator_name: incoming || 'Qəbul edən operator', operator_out: operator,
        priority_cards: result.priority_cards, maintenance_tickets: result.maintenance_tickets,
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

  const currentStep = useMemo(() => {
    if (confirmed) return 4
    if (result && !result.needs_clarification) return 4
    if (result && result.needs_clarification) return 3
    if (loading) return 2
    return 1
  }, [result, loading, confirmed])

  const isLive = (systemMode || '').startsWith('Live')
  const showDashboard = result && !result.needs_clarification

  return (
    <div className="min-h-full">
      {/* ===== Command header ===== */}
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-active/30 bg-active/10 shadow-glow-active">
              <Radar size={22} className="text-active" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-fg">
                Növbə<span className="text-active">Radarı</span>
              </h1>
              <p className="flex items-center gap-1.5 text-[11px] text-muted">
                <Factory size={11} aria-hidden="true" />
                <span className="mono">AzPolimer · Xətt №2</span>
                <span className="text-faint">·</span>
                <span className="mono rounded border border-line px-1.5 text-[10px] text-muted">Çağırış 01</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            {shift && (
              <span className="pill mono hidden border-line bg-surface-2 text-muted md:inline-flex">
                <CircleDot size={12} className="text-active" /> {shift}
              </span>
            )}
            <span className="pill border-line bg-surface-2 text-muted" title="Son sinxronizasiya">
              <RefreshCw size={12} /> <span className="mono">{syncedAt || '—'}</span>
            </span>
            {systemMode ? (
              <span className={`pill ${isLive ? 'border-success/45 bg-success/10 text-success' : 'border-warn/45 bg-warn/10 text-warn'}`}>
                {isLive ? <Radio size={13} /> : <ShieldCheck size={13} />}
                {isLive ? 'Canlı LLM' : 'Ehtiyat rejimi'}
              </span>
            ) : (
              <span className="pill border-critical/45 bg-critical/10 text-critical"><AlertCircle size={13} /> Əlaqə yoxdur</span>
            )}
          </div>
        </div>

        {/* At-a-glance 4-step workflow rail */}
        <div className="mx-auto flex max-w-[1500px] items-center gap-1 overflow-x-auto px-6 pb-3">
          {STEPS.map((s, i) => {
            const active = currentStep === s.n
            const done = currentStep > s.n
            return (
              <div key={s.n} className="flex items-center">
                <div className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 transition-all ${
                  active ? 'border-active/50 bg-active/10 text-active'
                    : done ? 'border-success/40 bg-success/5 text-success' : 'border-line bg-surface-1 text-faint'
                }`}>
                  <span className="mono text-xs font-bold">{done ? <Check size={13} /> : String(s.n).padStart(2, '0')}</span>
                  <s.icon size={14} aria-hidden="true" />
                  <span className="whitespace-nowrap text-xs font-medium">{s.label}</span>
                </div>
                {i < STEPS.length - 1 && <ArrowRight size={14} className="mx-0.5 shrink-0 text-line-strong" aria-hidden="true" />}
              </div>
            )
          })}
        </div>
      </header>

      {/* ===== Workspace ===== */}
      <main className="mx-auto max-w-[1500px] px-6 py-6">
        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] xl:grid-cols-[1.5fr_1fr]">
          {/* Primary workflow column */}
          <div className="space-y-6">
            <InputPanel
              presets={presets} operator={operator} setOperator={setOperator}
              shift={shift} setShift={setShift} note={note} setNote={setNote}
              onAnalyze={() => runAnalyze(null)} loading={loading}
            />

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-critical/50 bg-critical/10 p-4 text-sm font-semibold text-critical">
                <AlertCircle size={17} aria-hidden="true" /> {error}
              </div>
            )}

            {(loading || result) && <AgentTrace trace={result?.agent_trace} mode={result?.mode} loading={loading} />}

            {result?.needs_clarification && (
              <ClarificationGate questions={result.clarifying_questions}
                onSubmit={(answers) => runAnalyze(answers)} loading={loading} />
            )}

            {showDashboard && (
              <>
                <PriorityDashboard cards={result.priority_cards} tickets={result.maintenance_tickets} />

                {/* Human-in-the-loop sign-off bar */}
                <Panel className="animate-fade-up overflow-hidden p-0">
                  <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-5 py-3">
                    <UserCheck size={17} className="text-success" aria-hidden="true" />
                    <h2 className="font-display text-base font-semibold text-fg">İnsan təsdiqi — Növbəni Qəbul Et</h2>
                  </div>
                  <div className="p-5">
                    {confirmed ? (
                      <div className="flex items-center gap-3 rounded-xl border border-success/45 bg-success/10 p-4 text-sm font-semibold text-success">
                        <ShieldCheck size={20} aria-hidden="true" />
                        <span>
                          <span className="mono">{confirmed.shift_name}</span> təsdiqləndi və yaddaşa yazıldı.
                          Ümumi növbə sayı: <span className="mono">{confirmed.total_shifts}</span>
                        </span>
                      </div>
                    ) : (
                      <>
                        <p className="mb-3 text-xs text-muted">
                          Növbəni qəbul edən operator kritik riskləri gördüyünü təsdiqləyir və məsuliyyəti öz üzərinə götürür.
                        </p>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <label className="flex-1">
                            <span className="sr-only">Qəbul edən operator adı</span>
                            <input value={incoming} onChange={(e) => setIncoming(e.target.value)}
                              placeholder="Qəbul edən operatorun adı" className="ctrl focus-ring w-full" />
                          </label>
                          <button onClick={signOff} disabled={loading || !incoming.trim()}
                            className="focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-success px-5 py-3 text-sm font-bold text-bg shadow-glow-success transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none">
                            {loading ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
                            Kritik riskləri gördüm — Növbəni Qəbul Edirəm
                          </button>
                        </div>
                        {!incoming.trim() && (
                          <p className="mt-2 text-[11px] text-faint">Təsdiq üçün operator adını daxil edin.</p>
                        )}
                      </>
                    )}
                  </div>
                </Panel>

                <HandoverPreview md={result.handover_document_md} />
              </>
            )}
          </div>

          {/* Memory sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-[112px] lg:self-start">
            <HistoryViewer history={history} highlight={confirmed?.shift_name} />
          </aside>
        </div>
      </main>
    </div>
  )
}
