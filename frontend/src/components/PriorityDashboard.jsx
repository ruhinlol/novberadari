const SEV = {
  red: {
    label: 'Qırmızı Kritik / Eskalasiya',
    ring: 'border-danger/60 bg-danger/10',
    chip: 'bg-danger text-white',
    dot: 'bg-danger',
  },
  yellow: {
    label: 'Sarı Nəzarət',
    ring: 'border-warn/50 bg-warn/5',
    chip: 'bg-warn text-bg',
    dot: 'bg-warn',
  },
  green: {
    label: 'Yaşıl Tamamlandı',
    ring: 'border-accent/50 bg-accent/5',
    chip: 'bg-accent text-bg',
    dot: 'bg-accent',
  },
}

export default function PriorityDashboard({ cards, tickets }) {
  const groups = ['red', 'yellow', 'green']
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 font-bold text-accent">4</span>
        <h2 className="text-lg font-bold">Prioritet Lövhəsi</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {groups.map((sev) => {
          const list = cards.filter((c) => c.severity === sev)
          const s = SEV[sev]
          return (
            <div key={sev} className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${s.dot}`} />
                <h3 className="text-sm font-bold uppercase tracking-wide">{s.label}</h3>
                <span className="ml-auto font-mono text-sm text-mutedfg">{list.length}</span>
              </div>

              {list.length === 0 && (
                <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-mutedfg">
                  Element yoxdur
                </div>
              )}

              {list.map((c, i) => (
                <article key={i} className={`rounded-xl border p-4 ${s.ring}`}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold">{c.machine}</span>
                    {c.status === 'escalation' && (
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${s.chip}`}>
                        Eskalasiya
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold">{c.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-mutedfg">{c.detail}</p>
                  {c.source_citations?.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-bold uppercase text-danger">Mənbə:</span>
                      {c.source_citations.map((cit) => (
                        <span key={cit} className="rounded border border-danger/40 bg-danger/10 px-1.5 py-0.5 font-mono text-[10px] text-danger">
                          {cit}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        })}
      </div>

      {tickets.length > 0 && (
        <div className="mt-5 rounded-xl border-2 border-danger/50 bg-danger/5 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold uppercase text-danger">
            🔧 Avtomatik Texniki Xidmət Bileti
          </h3>
          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.ticket_id} className="rounded-lg border border-line bg-bg p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-danger px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {t.ticket_id}
                  </span>
                  <span className="text-sm font-bold">{t.title}</span>
                </div>
                <p className="mt-2 text-xs text-mutedfg">{t.reason}</p>
                <p className="mt-1 text-xs font-semibold text-fg">→ {t.recommended_action}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
