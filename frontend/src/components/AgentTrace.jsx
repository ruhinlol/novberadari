import {
  ClipboardList, Radar, ArrowRight, Lock, Radio, ShieldCheck, Database,
  FileText, ListTree, Wrench, ClipboardCheck, Sparkles, Repeat, Loader2,
} from 'lucide-react'
import { Panel, SectionHeader, StatusPill, Dot } from './ui'

const AGENT1 = 'Təhvil Hazırlayıcı'
const AGENT2_RAW = 'Readonly Audit & Risk Radarı'
const AGENT2 = 'Audit və Risk Radarı'

const TOOL_ICON = {
  raw_note: FileText,
  extractor: ListTree,
  'data/shifts_memory.json': Database,
  'recurrence-check': Radar,
  maintenance_ticket: Wrench,
  completeness: ClipboardCheck,
}
const toolIcon = (tool) => TOOL_ICON[tool] || Sparkles

function AgentNode({ icon: Icon, tone, name, role, active, done, readOnly }) {
  const ring = tone === 'active' ? 'border-active/50 bg-active/10' : 'border-success/50 bg-success/10'
  const txt = tone === 'active' ? 'text-active' : 'text-success'
  return (
    <div className={`relative flex-1 rounded-xl border bg-surface-2 p-4 transition-all ${
      active ? (tone === 'active' ? 'border-active/50 shadow-glow-active' : 'border-success/50 shadow-glow-success') : 'border-line'
    }`}>
      <div className="flex items-center gap-3">
        <span className={`relative flex h-11 w-11 items-center justify-center rounded-lg border ${ring}`}>
          <Icon size={20} className={txt} aria-hidden="true" />
          {active && <span className={`absolute -right-1 -top-1 flex h-3 w-3`}><Dot tone={tone} pulse /></span>}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-display text-sm font-semibold text-fg">{name}</p>
            {readOnly && (
              <span className="pill border-line bg-surface-3 px-1.5 py-0.5 text-[10px] text-muted" title="Bu agent yalnız oxu rejimindədir — heç bir fayla yazmır">
                <Lock size={10} /> Yalnız oxu
              </span>
            )}
          </div>
          <p className="truncate text-xs text-muted">{role}</p>
        </div>
      </div>
      <div className="mt-3">
        {active ? (
          <StatusPill tone={tone} icon={Loader2}><span className="animate-pulse">Emal edilir</span></StatusPill>
        ) : done ? (
          <StatusPill tone={tone} icon={ShieldCheck}>Tamamlandı</StatusPill>
        ) : (
          <StatusPill tone="neutral">Gözləyir</StatusPill>
        )}
      </div>
    </div>
  )
}

export default function AgentTrace({ trace, mode, loading }) {
  const steps = trace || []
  const done = steps.length > 0 && !loading
  const tools = [...new Set(steps.map((s) => s.tool))]
  const memoryReads = steps.filter((s) => s.tool === 'data/shifts_memory.json' || s.tool === 'recurrence-check').length
  const isLive = (mode || '').startsWith('Live')

  return (
    <Panel className="p-6 animate-fade-up">
      <SectionHeader
        step={2}
        icon={Radar}
        title="Görünən iki-agent prosesi"
        subtitle="Hazırlayıcı məlumatı strukturlaşdırır, Radar keçmiş növbələrlə yoxlayır"
        tone="active"
        right={
          mode && (
            <span className={`pill ${isLive ? 'border-success/45 bg-success/10 text-success' : 'border-warn/45 bg-warn/10 text-warn'}`}>
              {isLive ? <Radio size={13} /> : <ShieldCheck size={13} />}
              {isLive ? 'Canlı LLM' : 'Ehtiyat rejim'}
            </span>
          )
        }
      />

      {/* Pipeline nodes */}
      <div className="flex items-stretch gap-2">
        <AgentNode icon={ClipboardList} tone="active" name={`Agent 1 · ${AGENT1}`}
          role="Strukturlaşdırma və akt layihəsi" active={loading} done={done} />
        <div className="flex shrink-0 items-center" aria-hidden="true">
          <svg width="34" height="24" viewBox="0 0 34 24" className="text-line-strong">
            <line x1="2" y1="12" x2="30" y2="12" stroke="currentColor" strokeWidth="2"
              strokeDasharray="4 4" className={loading ? 'animate-flow-dash' : ''} />
          </svg>
          <ArrowRight size={16} className="-ml-2 text-line-strong" />
        </div>
        <AgentNode icon={Radar} tone="success" name={`Agent 2 · ${AGENT2}`}
          role="Keçmiş növbə auditi və risk radarı" active={loading} done={done} readOnly />
      </div>

      {/* Memory badges */}
      {done && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Database size={13} className="text-success" /> Yoxlanılan yaddaş:
          </span>
          <span className="pill mono border-success/40 bg-success/10 text-success">
            <Repeat size={11} /> {memoryReads} keçmiş-növbə sorğusu
          </span>
          {tools.map((t) => (
            <span key={t} className="pill mono border-line bg-surface-3 text-muted">{t}</span>
          ))}
        </div>
      )}

      {/* Ordered trace steps */}
      {done && (
        <ol className="mt-4 space-y-2">
          {steps.map((s) => {
            const a2 = s.agent === AGENT2_RAW
            const tone = a2 ? 'success' : 'active'
            const Icon = toolIcon(s.tool)
            return (
              <li key={s.step}
                className={`animate-fade-up flex gap-3 rounded-xl border bg-surface-2 p-3 ${a2 ? 'border-success/25' : 'border-active/25'}`}
                style={{ animationDelay: `${s.step * 55}ms` }}>
                <span className={`mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                  a2 ? 'border-success/40 bg-success/10 text-success' : 'border-active/40 bg-active/10 text-active'
                }`}>{String(s.step).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`pill ${tone === 'success' ? 'border-success/40 bg-success/10 text-success' : 'border-active/40 bg-active/10 text-active'}`}>
                      {a2 ? <Radar size={12} /> : <ClipboardList size={12} />}
                      {a2 ? AGENT2 : AGENT1}
                    </span>
                    <span className="mono flex items-center gap-1 text-xs text-faint">
                      <Icon size={12} /> {s.tool}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-fg">{s.action}</p>
                  <p className="text-xs text-muted">{s.finding}</p>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {loading && (
        <p className="mt-4 flex items-center gap-2 text-sm text-active">
          <Loader2 size={15} className="animate-spin" /> Agentlər işləyir — qeyd strukturlaşdırılır və yaddaş yoxlanılır…
        </p>
      )}
    </Panel>
  )
}
