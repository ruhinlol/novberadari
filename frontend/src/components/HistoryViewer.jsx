const BADGE = {
  red: 'bg-danger/15 text-danger border-danger/40',
  yellow: 'bg-warn/15 text-warn border-warn/40',
  green: 'bg-accent/15 text-accent border-accent/40',
}

export default function HistoryViewer({ history, highlight }) {
  if (!history) return null
  const { metrics, shifts } = history
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="mb-4 text-lg font-bold">🗄️ Növbə Yaddaşı</h2>

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Metric label="Keçmiş növbə" value={metrics.total_shifts} />
        <Metric label="Açıq risk" value={metrics.open_risks} tone="warn" />
        <Metric label="Təkrarlanan" value={metrics.recurring_alerts} tone="danger" />
      </div>

      <div className="max-h-[360px] space-y-3 overflow-auto pr-1">
        {[...shifts].reverse().map((s) => (
          <div
            key={s.shift_id}
            className={`rounded-xl border p-3 ${
              highlight === s.shift_name ? 'border-accent bg-accent/5 shadow-glow' : 'border-line bg-bg'
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-sm font-bold">{s.shift_name}</span>
              <span className="text-xs text-mutedfg">{s.date}</span>
            </div>
            <p className="mb-2 text-[11px] text-mutedfg">
              {s.operator_out || '—'} → {s.operator_in || '—'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {s.items.map((it, i) => (
                <span key={i} className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${BADGE[it.severity] || 'border-line'}`}>
                  {it.machine}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Metric({ label, value, tone }) {
  const color = tone === 'danger' ? 'text-danger' : tone === 'warn' ? 'text-warn' : 'text-accent'
  return (
    <div className="rounded-xl border border-line bg-bg p-3 text-center">
      <div className={`font-mono text-2xl font-extrabold ${color}`}>{value}</div>
      <div className="text-[11px] text-mutedfg">{label}</div>
    </div>
  )
}
