import {
  Activity, ArrowDownRight, ArrowRight, Check, ChevronRight, ClipboardCheck,
  FileText, Factory, Gauge, Mic2, Radar, ShieldCheck, Waves,
} from 'lucide-react'

const values = [
  {
    icon: Radar,
    index: '01',
    title: 'Çoxnövbəli Risk Radarı',
    body: 'Təkrarlanan nasazlıqları əvvəlki növbələrin sübutları ilə üzə çıxarır.',
  },
  {
    icon: ShieldCheck,
    index: '02',
    title: 'Aktiv Tamlıq Yoxlaması',
    body: 'Qeyddə çatışmayan hissə və sifariş məlumatını operatorla dəqiqləşdirir.',
  },
  {
    icon: ClipboardCheck,
    index: '03',
    title: 'İnsan Təsdiqi və Rəsmi Akt',
    body: 'Hər eskalasiya mənbəyə bağlanır və yaddaşa yalnız təsdiqdən sonra yazılır.',
  },
]

function PipelinePreview() {
  return (
    <section className="relative flex min-h-0 flex-col justify-center overflow-hidden rounded-3xl border border-line bg-surface-1/90 p-5 shadow-panel sm:p-7" aria-label="Növbə təhvilinin agent axını">
      <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-active/10 blur-3xl" />
      <div className="relative mb-5 flex items-center justify-between border-b border-line pb-4">
        <div>
          <p className="mono text-[10px] uppercase tracking-[0.22em] text-muted">Canlı agent axını</p>
          <p className="mt-1 font-display text-lg font-semibold text-fg">Növbə təhvilinin xəritəsi</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-success/35 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-50" /><span className="relative h-2 w-2 rounded-full bg-success" /></span>
          Hazırdır
        </span>
      </div>

      <div className="relative flex min-h-0 flex-col gap-2.5">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/90 px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-3 text-muted"><Mic2 size={17} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-fg">Səs / mətn qeydi</p><p className="mt-0.5 text-xs text-muted">Operatorun növbə qeydi</p></div>
          <span className="mono text-[10px] text-faint">GİRİŞ</span>
        </div>
        <div className="ml-[30px] h-3 border-l border-dashed border-line-strong" />
        <div className="flex items-center gap-3 rounded-xl border border-active/30 bg-active/5 px-4 py-3">
          <span className="mono flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-active/25 bg-active/10 text-xs font-bold text-active">01</span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-fg">Agent 1 · Hazırlayıcı</p><p className="mt-0.5 text-xs text-muted">Avadanlığı və görülən işi strukturlaşdırır</p></div>
          <Activity size={16} className="text-active" aria-hidden="true" />
        </div>
        <div className="ml-[30px] h-3 border-l border-dashed border-line-strong" />
        <div className="flex items-center gap-3 rounded-xl border border-active/30 bg-active/5 px-4 py-3">
          <span className="mono flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-active/25 bg-active/10 text-xs font-bold text-active">02</span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-fg">Agent 2 · Yalnız-Oxu Risk Radarı</p><p className="mt-0.5 text-xs text-muted">Keçmiş növbələri yoxlayır, mənbələri göstərir</p></div>
          <Radar size={17} className="text-active" aria-hidden="true" />
        </div>

        <div className="ml-[30px] h-3 border-l border-dashed border-critical/60" />
        <div className="rounded-xl border border-critical/45 bg-critical/10 p-4 shadow-glow-critical">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-critical/35 bg-critical/15 text-critical"><Gauge size={17} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-display text-sm font-bold text-fg">Ekstruder-02 · Kritik eskalasiya</p><span className="mono rounded border border-critical/40 px-2 py-0.5 text-[10px] font-semibold text-critical">YÜKSƏK RİSK</span></div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">Təkrarlanan müvəqqəti düzəliş · podşipnik yoxlanmalıdır</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="mono rounded-md border border-line-strong bg-bg/70 px-2 py-1 text-[10px] text-fg">Növbə #101</span>
                <span className="mono rounded-md border border-line-strong bg-bg/70 px-2 py-1 text-[10px] text-fg">Növbə #102</span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-critical"><FileText size={12} aria-hidden="true" /> MT-EKS02</span>
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-critical/20 pt-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted"><ShieldCheck size={14} className="text-success" aria-hidden="true" /> İnsan təsdiqi tələb olunur</span>
            <span className="mono text-faint">04 / 04</span>
          </div>
        </div>
      </div>
      <div className="relative mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="inline-flex items-center gap-2 text-[11px] text-muted"><Waves size={14} className="text-active" aria-hidden="true" /> Sübutla izlənən qərar axını</span>
        <span className="mono text-[10px] text-faint">AZPOLİMER / XƏTT 02</span>
      </div>
    </section>
  )
}

export default function LandingPage({ onEnter, onStartMain }) {
  return (
    <div className="landing-shell flex h-screen min-h-[620px] flex-col overflow-hidden bg-bg text-fg">
      <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-line px-5 py-4 sm:px-9 lg:px-14">
        <a href="#ana" onClick={(event) => event.preventDefault()} className="flex items-center gap-3" aria-label="NövbəRadarı ana səhifə">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-active/30 bg-active/10 shadow-glow-active"><Radar size={21} className="text-active" aria-hidden="true" /></span>
          <span className="font-display text-lg font-bold tracking-tight">Növbə<span className="text-active">Radarı</span><span className="ml-2 hidden align-middle font-mono text-[10px] font-medium tracking-widest text-faint sm:inline">AZ / 02</span></span>
        </a>
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface-1 px-3 py-2 sm:gap-2.5 sm:px-4">
          <Factory size={14} className="text-active" aria-hidden="true" />
          <span className="text-[10px] font-semibold tracking-wide text-muted sm:text-xs">Sənaye 4.0 Hakatonu 2026 <span className="text-faint">·</span> Çağırış 01</span>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col px-5 py-5 sm:px-9 sm:py-6 lg:px-14 lg:py-7">
        <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:gap-8 xl:gap-12">
          <section className="flex min-h-0 flex-col justify-center py-1">
            <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-active/25 bg-active/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-active sm:text-xs"><span className="h-1.5 w-1.5 rounded-full bg-active" />AzPolimer İstehsalat <span className="text-faint">·</span> İki-Agentli Sənaye Köməkçisi</div>
            <h1 className="max-w-[760px] font-display text-[clamp(2.35rem,4.8vw,5rem)] font-bold leading-[1.02] tracking-[-0.055em] text-fg">Növbə dəyişəndə heç bir <span className="text-active">kritik risk itməsin.</span></h1>
            <p className="mt-5 max-w-[650px] text-sm leading-relaxed text-muted sm:text-base lg:text-lg">Səsli və ya yazılı qeydi sübutlu təhvilə çevirin. Təkrarlanan riskləri növbələr arasında izləyin, qərarı operatorla təsdiqləyin.</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onEnter} className="focus-ring group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-active px-5 py-3 text-sm font-bold text-bg shadow-glow-active transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 sm:px-6 sm:text-base">
                Canlı Demoya Keç <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
              <button type="button" onClick={onStartMain} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-5 py-3 text-sm font-semibold text-fg transition-all duration-200 hover:border-active/50 hover:bg-surface-3 sm:px-6 sm:text-base">
                <ArrowDownRight size={17} className="text-active" aria-hidden="true" /> Əsas Ssenarini Başlat
              </button>
            </div>

            <div className="mt-7 grid max-w-[740px] grid-cols-1 gap-2 border-t border-line pt-4 sm:grid-cols-3 sm:gap-3">
              <div className="flex items-center gap-2 text-[11px] font-medium text-muted sm:text-xs"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-active"><Activity size={14} aria-hidden="true" /></span><span><b className="text-fg">2 Agent:</b> Hazırlayıcı + Yalnız-Oxu Audit</span></div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-muted sm:text-xs"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-active"><Radar size={14} aria-hidden="true" /></span><span>Çoxnövbəli Yaddaş</span></div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-muted sm:text-xs"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-success"><Check size={14} aria-hidden="true" /></span><span><b className="text-fg">0 ERP İnteqrasiyası</b> — Sabahdan Tətbiq</span></div>
            </div>
          </section>

          <PipelinePreview />
        </div>

        <section className="mt-5 grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:mt-6" aria-label="Əsas imkanlar">
          {values.map(({ icon: Icon, index, title, body }) => (
            <article key={index} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface-1/80 px-4 py-3 transition-colors duration-200 hover:border-line-strong sm:px-5 sm:py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-active"><Icon size={18} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><div className="mb-0.5 flex items-center gap-2"><span className="mono text-[9px] text-faint">{index}</span><h2 className="truncate text-xs font-bold text-fg sm:text-sm">{title}</h2></div><p className="line-clamp-2 text-[10px] leading-relaxed text-muted sm:text-[11px]">{body}</p></div>
              <ChevronRight size={15} className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-active" aria-hidden="true" />
            </article>
          ))}
        </section>
      </main>
      <footer className="flex shrink-0 items-center justify-between border-t border-line px-5 py-2.5 text-[9px] text-faint sm:px-9 lg:px-14">
        <span>AzPolimer İstehsalat <span className="mx-1.5 text-line-strong">/</span> Xətt №2</span><span className="mono tracking-wider">NÖVBƏLƏR ARASI DƏQİQLİK</span>
      </footer>
    </div>
  )
}
