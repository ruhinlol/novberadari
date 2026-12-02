import {
  ClipboardList, Radar, ArrowRight, Lock, Radio, ShieldCheck, Database,
  FileText, ListTree, Wrench, ClipboardCheck, Sparkles, Repeat, Loader2,
} from 'lucide-react'
import { Panel, SectionHeader, StatusPill, Dot } from './ui'

const AGENT1 = 'Təhvil Hazırlayıcı'
const AGENT2 = 'Audit və Risk Radarı'

const TOOL_ICON = {
  raw_note: FileText,
  extractor: ListTree,
  'offline-extractor': ListTree,
  'Gemini JSON · gemini-2.5-flash': Sparkles,
  'data/shifts_memory.json': Database,
  'Gemini JSON · tam növbə yaddaşı': Database,
  'recurrence-check': Radar,
  maintenance_ticket: Wrench,
  completeness: ClipboardCheck,
}
// Azerbaijani labels for the technical trace tools.
const TOOL_AZ = {
  raw_note: 'xam_qeyd',
  extractor: 'çıxarış',
  'offline-extractor': 'offline_çıxarış',
  'Gemini JSON · gemini-2.5-flash': 'gemini_çıxarış',
  'data/shifts_memory.json': 'yaddaş_faylı',
  'Gemini JSON · tam növbə yaddaşı': 'gemini_yaddaş_auditi',
  'recurrence-check': 'təkrarlanma_yoxlaması',
  maintenance_ticket: 'texniki_bilet',
  completeness: 'tamlıq_yoxlaması',
}
const MEMORY_TOOLS = new Set([
  'data/shifts_memory.json',
  'Gemini JSON · tam növbə yaddaşı',
  'recurrence-check',
])
const toolIcon = (tool) => TOOL_ICON[tool] || Sparkles
const toolAz = (tool) => TOOL_AZ[tool] || tool

function AgentNode({ icon: Icon, tone, name, role, active, done, readOnly }) {
  const ring = tone === 'active' ? 'border-active/50 bg-active/10' : 'border-success/50 bg-success/10'
  const txt = tone === 'active' ? 'text-active' : 'text-success'
  return (
    <div className={`relative flex-1 rounded-xl border bg-surface-2 p-3.5 transition-all ${
      active ? (tone === 'active' ? 'border-active/50 shadow-glow-active' : 'border-success/50 shadow-glow-success') : 'border-line'
    }`}>
      <div className="flex items-center gap-3">
        <span className={`relative flex h-10 w-10 items-center justify-center rounded-lg border ${ring}`}>
          <Icon size={18} className={txt} aria-hidden="true" />
          {active && <span className="absolute -right-1 -top-1"><Dot tone={tone} pulse /></span>}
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
      <div className="mt-2.5">
        {active ? <StatusPill tone={tone} icon={Loader2}><span className="animate-pulse">Emal edilir</span></StatusPill>
          : done ? <StatusPill tone={tone} icon={ShieldCheck}>Tamamlandı</StatusPill>
          : <StatusPill tone="neutral">Gözləyir</StatusPill>}
      </div>
    </div>
  )
}

export default function AgentTrace({ trace, mode, loading }) {
  const steps = trace || []
  const done = steps.length > 0 && !loading
  const tools = [...new Set(steps.map((s) => s.tool))]
  const memoryReads = steps.filter((s) => MEMORY_TOOLS.has(s.tool)).length
  const isLive = (mode || '').startsWith('Live')

  return (
    <Panel className="flex h-full min-h-0 flex-col p-6">
      <SectionHeader step={2} icon={Radar} title="Görünən iki-agent prosesi"
        subtitle="Hazırlayıcı məlumatı strukturlaşdırır, Radar keçmiş növbələrlə yoxlayır" tone="active"
        right={mode && (
          <span className={`pill ${isLive ? 'border-success/45 bg-success/10 text-success' : 'border-warn/45 bg-warn/10 text-warn'}`}>
            {isLive ? <Radio size={13} /> : <ShieldCheck size={13} />}{isLive ? 'Canlı LLM' : 'Ehtiyat rejim'}
          </span>
        )} />

      {/* Pipeline nodes (fixed) */}
      <div className="flex shrink-0 items-stretch gap-2">
        <AgentNode icon={ClipboardList} tone="active" name={`Agent 1 · ${AGENT1}`} role="Strukturlaşdırma və akt layihəsi" active={loading} done={done} />
        <div className="flex shrink-0 items-center" aria-hidden="true">
          <svg width="30" height="22" viewBox="0 0 30 22" className="text-line-strong">
            <line x1="2" y1="11" x2="26" y2="11" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className={loading ? 'animate-flow-dash' : ''} />
          </svg>
          <ArrowRight size={15} className="-ml-2 text-line-strong" />
        </div>
        <AgentNode icon={Radar} tone="success" name={`Agent 2 · ${AGENT2}`} role="Keçmiş növbə auditi və risk radarı" active={loading} done={done} readOnly />
      </div>

      {/* Memory badges (fixed) */}
      {done && (
        <div className="mt-3 flex shrink-0 flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted"><Database size={13} className="text-success" /> Yoxlanılan yaddaş:</span>
          <span className="pill mono border-success/40 bg-success/10 text-success"><Repeat size={11} /> {memoryReads} keçmiş-növbə sorğusu</span>
          {tools.map((t) => <span key={t} className="pill mono border-line bg-surface-3 text-muted">{toolAz(t)}</span>)}
        </div>
      )}

      {/* Trace steps (scrolls internally if needed) */}
      {done && (
        <ol className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {steps.map((s) => {
            const a2 = s.agent?.includes('Audit') || s.agent?.includes('Risk Radarı')
            const tone = a2 ? 'success' : 'active'
            const Icon = toolIcon(s.tool)
            return (
              <li key={s.step} className={`animate-fade-up flex gap-3 rounded-xl border bg-surface-2 p-2.5 ${a2 ? 'border-success/25' : 'border-active/25'}`}
                style={{ animationDelay: `${s.step * 45}ms` }}>
                <span className={`mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                  a2 ? 'border-success/40 bg-success/10 text-success' : 'border-active/40 bg-active/10 text-active'
                }`}>{String(s.step).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`pill ${a2 ? 'border-success/40 bg-success/10 text-success' : 'border-active/40 bg-active/10 text-active'}`}>
                      {a2 ? <Radar size={12} /> : <ClipboardList size={12} />}{a2 ? AGENT2 : AGENT1}
                    </span>
                    <span className="mono flex items-center gap-1 text-xs text-faint"><Icon size={12} /> {toolAz(s.tool)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-fg">{s.action}</p>
                  <p className="text-xs text-muted">{s.finding}</p>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {loading && (
        <p className="mt-3 flex shrink-0 items-center gap-2 text-sm text-active">
          <Loader2 size={15} className="animate-spin" /> Agentlər işləyir — qeyd strukturlaşdırılır və yaddaş yoxlanılır…
        </p>
      )}
    </Panel>
  )
}
