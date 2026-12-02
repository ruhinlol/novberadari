const AGENT_COLOR = {
  'Təhvil Hazırlayıcı': 'text-sky-300 border-sky-500/40 bg-sky-500/10',
  'Readonly Audit & Risk Radarı': 'text-accent border-accent/40 bg-accent/10',
}

export default function AgentTrace({ trace, mode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 font-bold text-accent">2</span>
          <h2 className="text-lg font-bold">Canlı Agent İzi</h2>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-bold ${
            mode?.startsWith('Live')
              ? 'border-accent/50 bg-accent/10 text-accent'
              : 'border-warn/50 bg-warn/10 text-warn'
          }`}
        >
          {mode?.startsWith('Live') ? '🟢 ' : '🟡 '}
          {mode}
        </span>
      </div>

      <ol className="space-y-2">
        {trace.map((s) => (
          <li
            key={s.step}
            className="trace-in flex gap-3 rounded-xl border border-line bg-bg p-3"
            style={{ animationDelay: `${s.step * 60}ms` }}
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-mutedfg">
              {s.step}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${AGENT_COLOR[s.agent] || 'text-fg border-line'}`}>
                  {s.agent}
                </span>
                <span className="font-mono text-xs text-mutedfg">↳ {s.tool}</span>
              </div>
              <p className="mt-1 text-sm font-medium">{s.action}</p>
              <p className="text-xs text-mutedfg">{s.finding}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
