import { useEffect, useMemo, useState } from 'react'
import {
  Radar, PenLine, ShieldQuestion, ShieldCheck, Radio, RefreshCw, Factory,
  CircleDot, Check, Loader2, UserCheck, AlertCircle, ArrowRight, ArrowLeft,
  RotateCcw, ScrollText, Sun, Moon,
} from 'lucide-react'
import * as api from './api'
import InputPanel from './components/InputPanel'
import AgentTrace from './components/AgentTrace'
import ClarificationGate from './components/ClarificationGate'
import PriorityDashboard from './components/PriorityDashboard'
import HandoverModal from './components/HandoverModal'
import HistoryViewer from './components/HistoryViewer'
import LandingPage from './components/LandingPage'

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

  const [step, setStep] = useState(1)
  const [actOpen, setActOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [showLanding, setShowLanding] = useState(true)
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('nr-theme') || 'light' } catch { return 'light' }
  })
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try { localStorage.setItem('nr-theme', theme) } catch { /* ignore */ }
  }, [theme])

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
      setResult(res); setSystemMode(res.mode)
      return res
    } catch {
      setError('Backend ilə əlaqə yoxdur. Backend işləyirmi? (port 5050)')
      return null
    } finally {
      setLoading(false)
    }
  }

  // Step 1 → run analysis, move to the visible pipeline (Step 2).
  const handleAnalyze = async () => {
    setStep(2)
    await runAnalyze(null)
  }

  // Step 3 → answer clarification, lock the report, advance to the dashboard.
  const handleClarify = async (answers) => {
    const res = await runAnalyze(answers)
    if (res && !res.needs_clarification) setStep(4)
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

  const handleReset = async () => {
    setResetting(true)
    try {
      await api.reset()
      setResult(null); setError(''); setConfirmed(null)
      setNote(''); setOperator(''); setShift(''); setIncoming('')
      setActOpen(false); setStep(1)
      await loadHistory()
    } catch {
      setError('Sıfırlama alınmadı. Backend işləyirmi?')
    } finally {
      setResetting(false)
    }
  }

  const showDashboard = result && !result.needs_clarification
  const enabled = (n) =>
    n === 1 || (n === 2 && (loading || result)) ||
    (n === 3 && result?.needs_clarification) || (n === 4 && showDashboard)
  const goto = (n) => enabled(n) && setStep(n)

  const isLive = (systemMode || '').startsWith('Live')

  const startMainDemo = () => {
    const main = presets.find((preset) => preset.id === 'main_demo')
    if (main) {
      setNote(main.raw_note)
      setOperator(main.operator_name)
      setShift(main.shift_name)
    }
    setResult(null)
    setConfirmed(null)
    setError('')
    setStep(1)
    setShowLanding(false)
  }

  if (showLanding) {
    return <LandingPage onEnter={() => setShowLanding(false)} onStartMain={startMainDemo} />
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* ===== Command header (fixed) ===== */}
      <header className="app-header shrink-0 border-b border-line backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-6 py-3">
          <button type="button" onClick={() => setShowLanding(true)} aria-label="Ana s&#601;hif&#601;y&#601; qay&#305;t"
            className="focus-ring flex items-center gap-3 rounded-xl text-left transition-opacity hover:opacity-80">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-active/30 bg-active/10 shadow-glow-active">
              <Radar size={21} className="text-active" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-lg font-bold tracking-tight text-fg">
                N&#246;vb&#601;<span className="text-active">Radar&#305;</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-muted">
                <Factory size={11} aria-hidden="true" />
                <span className="mono">AzPolimer &#183; X&#601;tt &#8470;2</span>
                <span className="text-faint">&#183;</span>
                <span className="mono rounded border border-line px-1.5 text-[10px] text-muted">&#199;a&#287;&#305;r&#305;&#351; 01</span>
              </span>
            </span>
          </button>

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
                {isLive ? <Radio size={13} /> : <ShieldCheck size={13} />}{isLive ? 'Canlı LLM' : 'Ehtiyat rejimi'}
              </span>
            ) : (
              <span className="pill border-critical/45 bg-critical/10 text-critical"><AlertCircle size={13} /> Əlaqə yoxdur</span>
            )}
            <button onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'İşıqlı rejim' : 'Tünd rejim'} aria-label="Rejimi dəyiş"
              className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted transition-all hover:border-active/50 hover:text-active">
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button onClick={handleReset} disabled={resetting}
              title="Demoyu təmiz 3 növbəyə (#101–#103) sıfırla"
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold text-muted transition-all hover:border-critical/50 hover:text-critical disabled:opacity-50">
              {resetting ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />} Sıfırla
            </button>
          </div>
        </div>

        {/* Clickable 4-step stage switcher */}
        <div className="mx-auto flex max-w-[1500px] items-center gap-1 overflow-x-auto px-6 pb-2.5">
          {STEPS.map((s, i) => {
            const active = step === s.n
            const done = step > s.n && enabled(s.n)
            const canGo = enabled(s.n)
            return (
              <div key={s.n} className="flex items-center">
                <button onClick={() => goto(s.n)} disabled={!canGo} aria-current={active ? 'step' : undefined}
                  className={`focus-ring flex items-center gap-2 rounded-lg border px-3 py-1.5 transition-all ${
                    active ? 'border-active/50 bg-active/10 text-active'
                      : done ? 'border-success/40 bg-success/5 text-success hover:bg-success/10'
                      : canGo ? 'border-line bg-surface-1 text-muted hover:border-line-strong hover:text-fg'
                      : 'cursor-not-allowed border-line bg-surface-1 text-faint opacity-55'
                  }`}>
                  <span className="mono text-xs font-bold">{done ? <Check size={13} /> : String(s.n).padStart(2, '0')}</span>
                  <s.icon size={14} aria-hidden="true" />
                  <span className="whitespace-nowrap text-xs font-medium">{s.label}</span>
                </button>
                {i < STEPS.length - 1 && <ArrowRight size={14} className="mx-0.5 shrink-0 text-line-strong" aria-hidden="true" />}
              </div>
            )
          })}
        </div>
      </header>

      {/* ===== Workspace (fills remaining viewport) ===== */}
      <main className="mx-auto min-h-0 w-full max-w-[1500px] flex-1 px-6 py-4">
        <div className="grid h-full min-h-0 gap-5 lg:grid-cols-[1fr_360px]">
          {/* Stage */}
          <section className="flex min-h-0 flex-col">
            <div key={step} className="min-h-0 flex-1 animate-fade-up">
              {step === 1 && (
                <InputPanel presets={presets} operator={operator} setOperator={setOperator}
                  shift={shift} setShift={setShift} note={note} setNote={setNote}
                  onAnalyze={handleAnalyze} loading={loading} />
              )}
              {step === 2 && <AgentTrace trace={result?.agent_trace} mode={result?.mode} loading={loading} />}
              {step === 3 && result?.needs_clarification && (
                <ClarificationGate questions={result.clarifying_questions} onSubmit={handleClarify} loading={loading} />
              )}
              {step === 4 && showDashboard && (
                <PriorityDashboard cards={result.priority_cards} tickets={result.maintenance_tickets} />
              )}
            </div>

            {error && (
              <div className="mt-3 flex shrink-0 items-center gap-2 rounded-xl border border-critical/50 bg-critical/10 p-3 text-sm font-semibold text-critical">
                <AlertCircle size={17} aria-hidden="true" /> {error}
              </div>
            )}

            {/* ---- Stage navigation ---- */}
            {step === 2 && (
              <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
                <button onClick={() => goto(1)} className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm font-semibold text-muted hover:border-line-strong hover:text-fg">
                  <ArrowLeft size={16} /> Geri
                </button>
                <button onClick={() => goto(result?.needs_clarification ? 3 : 4)} disabled={!result || loading}
                  className="focus-ring inline-flex items-center gap-2 rounded-xl bg-active px-5 py-2.5 text-sm font-bold text-bg shadow-glow-active transition-all hover:brightness-110 disabled:opacity-45 disabled:shadow-none">
                  Davam et → {result?.needs_clarification ? 'Aydınlaşdırma' : 'Nəticə'} <ArrowRight size={16} />
                </button>
              </div>
            )}
            {step === 3 && (
              <div className="mt-3 flex shrink-0">
                <button onClick={() => goto(2)} className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm font-semibold text-muted hover:border-line-strong hover:text-fg">
                  <ArrowLeft size={16} /> Geri
                </button>
              </div>
            )}

            {/* ---- Step 4: pinned Human-in-the-Loop sign-off bar ---- */}
            {step === 4 && showDashboard && (
              <div className="mt-3 shrink-0 rounded-2xl border border-line bg-surface-1 p-3 shadow-panel">
                {confirmed ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-success">
                      <ShieldCheck size={19} aria-hidden="true" />
                      <span><span className="mono">{confirmed.shift_name}</span> təsdiqləndi və yaddaşa yazıldı · Ümumi növbə: <span className="mono">{confirmed.total_shifts}</span></span>
                    </div>
                    <button onClick={() => setActOpen(true)} className="focus-ring inline-flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm font-semibold text-fg hover:border-active/50 hover:text-active">
                      <ScrollText size={16} /> Növbə Təhvil Aktı
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
                    <div className="flex items-center gap-2 text-xs text-muted lg:w-56">
                      <UserCheck size={16} className="shrink-0 text-success" aria-hidden="true" />
                      Növbəni qəbul edən operator məsuliyyəti öz üzərinə götürür.
                    </div>
                    <input value={incoming} onChange={(e) => setIncoming(e.target.value)}
                      placeholder="Qəbul edən operatorun adı" className="ctrl focus-ring flex-1" aria-label="Qəbul edən operator adı" />
                    <button onClick={() => setActOpen(true)} className="focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-sm font-semibold text-fg hover:border-active/50 hover:text-active">
                      <ScrollText size={16} /> Təhvil Aktı
                    </button>
                    <button onClick={signOff} disabled={loading || !incoming.trim()}
                      className="focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-success px-5 py-2.5 text-sm font-bold text-bg shadow-glow-success transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none">
                      {loading ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
                      Kritik riskləri gördüm — Növbəni Qəbul Edirəm
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Memory sidebar (fixed on the right) */}
          <aside className="hidden min-h-0 lg:block">
            <HistoryViewer history={history} highlight={confirmed?.shift_name} />
          </aside>
        </div>
      </main>

      <HandoverModal md={result?.handover_document_md} open={actOpen} onClose={() => setActOpen(false)}
        onChange={(text) => setResult((current) => current ? { ...current, handover_document_md: text } : current)} />
    </div>
  )
}
