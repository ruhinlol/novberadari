import { useMemo } from 'react'
import {
  ShieldAlert, Eye, CheckCircle2, ArrowRightCircle, History, Wrench,
  Users, Clock, Cpu, AlertTriangle,
} from 'lucide-react'
import { Panel, SectionHeader, StatusPill, Dot, TONE, SEV_TONE, STATUS_AZ } from './ui'

const COLUMN = [
  { sev: 'red', tone: 'critical', title: 'Kritik / Eskalasiya', icon: ShieldAlert },
  { sev: 'yellow', tone: 'warn', title: 'Nəzarət', icon: Eye },
  { sev: 'green', tone: 'success', title: 'Tamamlandı', icon: CheckCircle2 },
]

const ACTION_AZ = {
  escalation: 'Təcili texniki müdaxilə — daimi həll',
  temporary: 'Ehtiyat hissə sifarişini təsdiqlə',
  watch: 'Növbəti növbədə nəzarət et',
  pending: 'Sifarişin gəlişini izlə',
  resolved: 'Əlavə tədbir tələb olunmur',
  permanent: 'Planlı təmirə sal',
}
const ROLE_AZ = (status) =>
  status === 'escalation' || status === 'permanent' ? 'Texniki Xidmət'
    : status === 'resolved' ? null : 'Növbə Operatoru'

function RiskCard({ card, action }) {
  const tone = SEV_TONE[card.severity] || 'neutral'
  const t = TONE[tone]
  const isCritical = card.status === 'escalation' || card.severity === 'red'
  const role = ROLE_AZ(card.status)
  const suggested = action || ACTION_AZ[card.status] || '—'
  return (
    <article className={`animate-fade-up rounded-xl border bg-surface-2 p-4 ${t.border} ${isCritical ? t.glow : ''}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="mono flex items-center gap-1.5 text-sm font-semibold text-fg">
          <Cpu size={14} className={t.text} aria-hidden="true" /> {card.machine}
        </span>
        {card.status === 'escalation' ? (
          <span className={`pill ${t.border} ${t.bg} ${t.text} animate-pulse-critical`}>
            <AlertTriangle size={12} /> Eskalasiya
          </span>
        ) : (
          <StatusPill tone={tone}>{STATUS_AZ[card.status] || card.status}</StatusPill>
        )}
      </div>

      <h4 className="font-display text-[15px] font-semibold leading-snug text-fg">{card.title}</h4>
      <p className="mt-1 text-xs leading-relaxed text-muted">{card.detail}</p>

      <div className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-surface-1 px-3 py-2">
        <ArrowRightCircle size={15} className={`mt-0.5 shrink-0 ${t.text}`} aria-hidden="true" />
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Tövsiyə olunan addım</p>
          <p className="text-xs font-medium text-fg">{suggested}</p>
        </div>
      </div>

      {(role || card.source_citations?.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {role && (
            <span className="pill border-line bg-surface-3 text-muted">
              <Users size={12} /> {role}
            </span>
          )}
          {card.source_citations?.length > 0 && (
            <span className={`pill max-w-full ${t.border} ${t.bg} ${t.text}`} title="Mənbə qeydi və ya keçmiş növbə istinadı">
              <History size={12} className="shrink-0" />
              <span className="mono break-words">Mənbə: {card.source_citations.join(' · ')}</span>
            </span>
          )}
        </div>
      )}
    </article>
  )
}

function TicketCard({ ticket, createdAt }) {
  const stopHours = Number(ticket.estimated_stop_hours || 0)
  const downtimeRisk = Number(ticket.estimated_downtime_risk_azn || 0)
  return (
    <div className="animate-fade-up rounded-xl border border-critical/40 bg-critical/5 p-4 shadow-glow-critical">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-critical">
          <Wrench size={16} aria-hidden="true" /> Avtomatik Texniki Xidmət Bileti
        </span>
        <span className="pill mono border-critical/50 bg-critical/15 text-critical">{ticket.ticket_id}</span>
      </div>

      <h4 className="font-display text-[15px] font-semibold text-fg">{ticket.title}</h4>

      {downtimeRisk > 0 && (
        <p className="mt-2 rounded-lg border border-critical/25 bg-critical/10 px-3 py-2 text-xs font-semibold text-critical">
          Potensial dayanma riski: ~{stopHours} saat · ~{downtimeRisk.toLocaleString('az-AZ')} AZN (hipotetik)
        </p>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <Field label="Avadanlıq"><span className="mono text-fg">{ticket.machine}</span></Field>
        <Field label="Prioritet">
          <span className="pill border-critical/50 bg-critical/15 text-critical">
            <Dot tone="critical" /> {ticket.priority === 'critical' ? 'Kritik' : ticket.priority}
          </span>
        </Field>
        <Field label="Status"><span className="pill border-warn/45 bg-warn/10 text-warn">Açıq</span></Field>
        <Field label="Yaradılma vaxtı"><span className="mono flex items-center gap-1 text-muted"><Clock size={12} /> {createdAt}</span></Field>
      </dl>

      <div className="mt-3 border-t border-critical/20 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Problemin xülasəsi</p>
        <p className="mt-0.5 text-xs text-muted">{ticket.reason}</p>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-faint">Təklif olunan tədbir</p>
        <p className="mt-0.5 text-xs font-medium text-fg">{ticket.recommended_action}</p>
        {ticket.source_citations?.length > 0 && (
          <span className="pill mono mt-2 border-critical/40 bg-critical/10 text-critical">
            <History size={11} /> Mənbə: {ticket.source_citations.join(', ')}
          </span>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-faint">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}

export default function PriorityDashboard({ cards, tickets }) {
  const createdAt = useMemo(() => {
    const d = new Date()
    const p = (n) => String(n).padStart(2, '0')
    return `${p(d.getHours())}:${p(d.getMinutes())} · ${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
  }, [tickets])

  const actionFor = (card) => {
    if (card.status === 'escalation') {
      const tk = tickets.find((t) => t.machine === card.machine)
      if (tk) return tk.recommended_action
    }
    return null
  }

  return (
    <Panel className="flex h-full min-h-0 flex-col p-6">
      <SectionHeader step={4} icon={ShieldAlert} title="Prioritet paneli"
        subtitle="Risklər səviyyəyə görə — mənbə istinadları və avtomatik bilet" tone="critical" />

      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1 lg:grid-cols-3 lg:items-start">
        {COLUMN.map((col) => {
          const list = cards.filter((c) => c.severity === col.sev)
          const t = TONE[col.tone]
          return (
            <div key={col.sev} className="flex flex-col gap-3">
              <div className={`flex items-center gap-2 rounded-lg border ${t.border} ${t.bg} px-3 py-2`}>
                <col.icon size={15} className={t.text} aria-hidden="true" />
                <h3 className={`text-sm font-semibold ${t.text}`}>{col.title}</h3>
                <span className={`mono ml-auto rounded-md border ${t.border} px-1.5 text-xs font-bold ${t.text}`}>{list.length}</span>
              </div>
              {list.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-xs text-faint">
                  Element yoxdur
                </div>
              ) : (
                list.map((c, i) => <RiskCard key={`${c.machine}-${i}`} card={c} action={actionFor(c)} />)
              )}
            </div>
          )
        })}
      </div>

      {tickets.length > 0 && (
        <div className="mt-4 max-h-[42%] shrink-0 space-y-3 overflow-y-auto">
          {tickets.map((t) => <TicketCard key={t.ticket_id} ticket={t} createdAt={createdAt} />)}
        </div>
      )}
    </Panel>
  )
}
