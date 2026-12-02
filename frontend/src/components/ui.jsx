// Shared design-system primitives: tone tokens, section headers, pills, buttons.
// Full Tailwind class strings (no dynamic color concatenation) so JIT keeps them.
import { ShieldAlert, Eye, CheckCircle2, Activity, Circle } from 'lucide-react'

export const TONE = {
  critical: {
    text: 'text-critical', border: 'border-critical/45', ring: 'ring-critical/40',
    bg: 'bg-critical/10', soft: 'bg-critical/15', dot: 'bg-critical', glow: 'shadow-glow-critical',
    label: 'Kritik', icon: ShieldAlert,
  },
  warn: {
    text: 'text-warn', border: 'border-warn/45', ring: 'ring-warn/40',
    bg: 'bg-warn/10', soft: 'bg-warn/15', dot: 'bg-warn', glow: '',
    label: 'Nəzarət', icon: Eye,
  },
  success: {
    text: 'text-success', border: 'border-success/45', ring: 'ring-success/40',
    bg: 'bg-success/10', soft: 'bg-success/15', dot: 'bg-success', glow: 'shadow-glow-success',
    label: 'Tamamlandı', icon: CheckCircle2,
  },
  active: {
    text: 'text-active', border: 'border-active/45', ring: 'ring-active/40',
    bg: 'bg-active/10', soft: 'bg-active/15', dot: 'bg-active', glow: 'shadow-glow-active',
    label: 'Emal', icon: Activity,
  },
  neutral: {
    text: 'text-muted', border: 'border-line', ring: 'ring-line-strong',
    bg: 'bg-surface-2', soft: 'bg-surface-3', dot: 'bg-faint', glow: '',
    label: '', icon: Circle,
  },
}

// Map backend severity -> tone key
export const SEV_TONE = { red: 'critical', yellow: 'warn', green: 'success' }

// Azerbaijani labels for item.status
export const STATUS_AZ = {
  temporary: 'Müvəqqəti',
  escalation: 'Eskalasiya',
  watch: 'İzləmədə',
  resolved: 'Həll olundu',
  pending: 'Gözləmədə',
  permanent: 'Daimi',
}

export function Panel({ as: Tag = 'section', className = '', children }) {
  return <Tag className={`panel ${className}`}>{children}</Tag>
}

// Panel header with a monospaced step index, lucide icon, title + optional right slot.
export function SectionHeader({ step, icon: Icon, title, subtitle, tone = 'neutral', right }) {
  const t = TONE[tone]
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        {step != null && (
          <span className={`mono flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${t.border} ${t.bg} text-sm font-bold ${t.text}`}>
            {String(step).padStart(2, '0')}
          </span>
        )}
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-fg">
            {Icon && <Icon size={18} className={t.text} aria-hidden="true" />}
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  )
}

export function StatusPill({ tone = 'neutral', icon: Icon, children, className = '' }) {
  const t = TONE[tone]
  return (
    <span className={`pill ${t.border} ${t.bg} ${t.text} ${className}`}>
      {Icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </span>
  )
}

export function Dot({ tone = 'neutral', pulse = false }) {
  const t = TONE[tone]
  return (
    <span className="relative inline-flex h-2.5 w-2.5">
      {pulse && <span className={`absolute inline-flex h-full w-full rounded-full ${t.dot} opacity-60 animate-ping`} />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${t.dot}`} />
    </span>
  )
}

const BTN = {
  primary: 'bg-active text-bg hover:brightness-110 shadow-glow-active',
  success: 'bg-success text-bg hover:brightness-110 shadow-glow-success',
  warn: 'bg-warn text-bg hover:brightness-110',
  ghost: 'border border-line bg-surface-2 text-fg hover:border-line-strong hover:bg-surface-3',
}

export function Button({ variant = 'primary', icon: Icon, iconRight: IconRight, className = '', children, ...props }) {
  return (
    <button
      className={`focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none ${BTN[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={17} aria-hidden="true" />}
      {children}
      {IconRight && <IconRight size={17} aria-hidden="true" />}
    </button>
  )
}
