import { Database, Layers, AlertCircle, Repeat, Cpu, ArrowRight, Radar } from 'lucide-react'
import { Panel, SectionHeader, TONE, SEV_TONE } from './ui'

function StatTile({ icon: Icon, label, value, tone }) {
  const t = TONE[tone]
  return (
    <div className="panel-inset p-3 text-center">
      <Icon size={16} className={`mx-auto mb-1 ${t.text}`} aria-hidden="true" />
      <div className={`mono text-2xl font-bold leading-none ${t.text}`}>{value}</div>
      <div className="mt-1 text-[11px] text-muted">{label}</div>
    </div>
  )
}

export default function HistoryViewer({ history, highlight }) {
  if (!history) {
    return (
      <Panel className="flex h-full flex-col p-6">
        <SectionHeader icon={Database} title="Növbə Yaddaşı" tone="neutral" />
        <p className="text-xs text-faint">Yaddaş yüklənir…</p>
      </Panel>
    )
  }
  const { metrics, shifts } = history
  const recurring = Object.entries(metrics.recurring_detail || {})

  return (
    <Panel className="flex h-full min-h-0 flex-col p-6">
      <SectionHeader icon={Database} title="Növbə Yaddaşı"
        subtitle="Keçmiş növbələr cari risk analizini qidalandırır" tone="success" />

      <div className="mb-4 grid shrink-0 grid-cols-3 gap-2.5">
        <StatTile icon={Layers} label="Keçmiş növbə" value={metrics.total_shifts} tone="active" />
        <StatTile icon={AlertCircle} label="Açıq risk" value={metrics.open_risks} tone="warn" />
        <StatTile icon={Repeat} label="Təkrarlanan" value={metrics.recurring_alerts} tone="critical" />
      </div>

      {/* Recurring-risk indicator — the memory→analysis link */}
      {recurring.length > 0 && (
        <div className="mb-4 shrink-0 rounded-r-lg border-l-4 border-l-red-500 border-y border-r border-white/10 bg-red-950/70 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-critical">
            <Radar size={13} aria-hidden="true" /> Təkrarlanan risk aşkarlandı
          </p>
          <div className="space-y-1.5">
            {recurring.map(([machine, src]) => (
              <div key={machine} className="flex min-w-0 flex-col gap-1.5 text-xs">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="mono flex min-w-0 items-center gap-1.5 whitespace-nowrap font-bold text-white"><Cpu size={12} className="shrink-0 text-red-300" aria-hidden="true" /> {machine}</span>
                  <b className="mono shrink-0 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{src.length}× TƏKRAR</b>
                </div>
                <span className="mono flex min-w-0 flex-wrap items-center gap-x-1 text-[11px] leading-relaxed text-red-200">
                  {src.map((citation, index) => <span key={citation} className="whitespace-nowrap">{citation}{index < src.length - 1 ? ',' : ''}</span>)}
                  <ArrowRight size={11} aria-hidden="true" />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent shifts */}
      <p className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-wide text-faint">Son növbələr</p>
      <div className="min-h-0 flex-1 space-y-2.5 overflow-auto pr-1">
        {[...shifts].reverse().map((s) => {
          const isNew = highlight === s.shift_name
          return (
            <div key={s.shift_id}
              className={`rounded-xl border p-3 transition-all ${isNew ? 'border-success/50 bg-success/5 shadow-glow-success' : 'border-line bg-surface-2'}`}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="mono text-sm font-bold text-fg">{s.shift_name}</span>
                <span className="mono text-[11px] text-faint">{s.date}</span>
              </div>
              <p className="mb-2 flex items-center gap-1 text-[11px] text-muted">
                {s.operator_out || '—'} <ArrowRight size={10} /> {s.operator_in || '—'}
                {isNew && <span className="pill ml-auto border-success/45 bg-success/10 px-1.5 py-0 text-[10px] text-success">Yeni təsdiq</span>}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {s.items.map((it, i) => {
                  const normal = it.severity === 'green'
                  const t = TONE[SEV_TONE[it.severity] || 'neutral']
                  return (
                    <span key={i} className={`pill mono px-2 py-0.5 text-[11px] ${normal ? 'border-white/10 bg-white/[0.03] text-zinc-400' : `${t.border} ${t.bg} ${t.text}`}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${normal ? 'bg-emerald-500/70' : t.dot}`} /> {it.machine}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}
