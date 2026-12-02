import {
  Activity, ArrowDownRight, ArrowRight, Check, ClipboardCheck,
  FileText, Factory, Gauge, Mic2, Radar, ShieldCheck, Waves,
} from 'lucide-react'

const values = [
  {
    index: '01',
    title: 'Çoxnövbəli Risk Radarı',
    body: 'Təkrarlanan nasazlıq əvvəlki növbələrlə tutuşdurulur.',
  },
  {
    index: '02',
    title: 'Aktiv Tamlıq Yoxlaması',
    body: 'Çatışmayan hissə və sifariş məlumatı dəqiqləşdirilir.',
  },
  {
    index: '03',
    title: 'İnsan Təsdiqi və Rəsmi Akt',
    body: 'Təhvil operator təsdiqindən sonra yaddaşa yazılır.',
  },
]

function PipelinePreview() {
  return (
    <section
      className="relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-neutral-950/80 p-5 sm:p-6"
      aria-label="Növbə təhvilinin agent axını"
    >
      <div className="flex shrink-0 items-start justify-between border-b border-white/10 pb-4">
        <div>
          <p className="mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">Əməliyyat axını / 04 mərhələ</p>
          <h2 className="mt-1.5 font-display text-lg font-semibold tracking-tight text-white">Növbə təhvili</h2>
        </div>
        <span className="mono pt-1 text-[11px] uppercase tracking-wider text-zinc-400">AzPolimer · X02</span>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col justify-center py-4">
        <div className="absolute bottom-8 left-[15px] top-8 border-l border-dashed border-white/15" aria-hidden="true" />
        <div className="relative grid grid-cols-[32px_1fr_auto] items-center gap-x-3 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/10 bg-neutral-900 text-zinc-400"><Mic2 size={15} aria-hidden="true" /></span>
          <div><p className="text-sm font-medium text-zinc-100">Səs / mətn qeydi</p><p className="mt-0.5 text-xs text-zinc-400">Operatorun növbə qeydi</p></div>
          <span className="mono text-[11px] tracking-wider text-zinc-400">GİRİŞ</span>
        </div>
        <div className="relative grid grid-cols-[32px_1fr_auto] items-center gap-x-3 border-t border-white/[0.06] py-3">
          <span className="mono flex h-8 w-8 items-center justify-center rounded-sm border border-white/10 bg-neutral-900 text-[11px] text-zinc-400">01</span>
          <div><p className="text-sm font-medium text-zinc-100">Agent 1 · Hazırlayıcı</p><p className="mt-0.5 text-xs text-zinc-400">Qeydi avadanlıq və görülən iş üzrə ayırır</p></div>
          <Activity size={15} className="text-zinc-400" aria-hidden="true" />
        </div>
        <div className="relative grid grid-cols-[32px_1fr_auto] items-center gap-x-3 border-t border-white/[0.06] py-3">
          <span className="mono flex h-8 w-8 items-center justify-center rounded-sm border border-white/10 bg-neutral-900 text-[11px] text-zinc-400">02</span>
          <div><p className="text-sm font-medium text-zinc-100">Agent 2 · Yalnız-Oxu Risk Radarı</p><p className="mt-0.5 text-xs text-zinc-400">Keçmiş növbələri və mənbə qeydlərini yoxlayır</p></div>
          <Radar size={15} className="text-zinc-400" aria-hidden="true" />
        </div>
        <div className="relative mt-2 border border-red-500/45 bg-red-950/30 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 text-red-400"><Gauge size={16} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="font-display text-sm font-semibold text-white">Ekstruder-02 · Kritik eskalasiya</p>
                <span className="mono text-[11px] uppercase tracking-wider text-red-400">Yüksək risk</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">Təkrarlanan müvəqqəti düzəliş · podşipnik yoxlanmalıdır</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="mono text-[11px] text-zinc-300">Növbə #101</span>
                <span className="mono text-[11px] text-zinc-300">Növbə #102</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-red-400"><FileText size={11} aria-hidden="true" /> MT-EKS02</span>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-red-500/20 pt-2.5 text-[11px] text-zinc-400">
                <ShieldCheck size={13} className="text-zinc-400" aria-hidden="true" /> İnsan təsdiqi tələb olunur
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-2"><Waves size={13} aria-hidden="true" /> Mənbəyə bağlı qərar</span>
        <span className="mono tracking-wider">04 / 04</span>
      </div>
    </section>
  )
}

export default function LandingPage({ onEnter, onStartMain }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-neutral-950 text-white xl:h-screen xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-4 sm:px-10 lg:px-14">
        <a href="#ana" onClick={(event) => event.preventDefault()} className="flex items-center gap-3" aria-label="NövbəRadarı ana səhifə">
          <span className="flex h-9 w-9 items-center justify-center border border-white/15 bg-neutral-900 text-white"><Radar size={18} aria-hidden="true" /></span>
          <span className="font-display text-base font-semibold tracking-tight">NövbəRadarı</span>
        </a>
        <div className="flex items-center gap-2.5 text-[11px] font-medium tracking-wide text-zinc-400 sm:text-xs">
          <Factory size={13} className="text-zinc-400" aria-hidden="true" />
          <span>Sənaye 4.0 Hakatonu 2026 <span className="text-zinc-400">·</span> Çağırış 01</span>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col px-6 py-5 sm:px-10 sm:py-6 lg:px-14 lg:py-7">
        <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[1.16fr_0.84fr] lg:gap-10 xl:gap-14">
          <section className="flex min-h-0 flex-col justify-center py-1">
            <p className="mono mb-5 text-[11px] font-medium uppercase tracking-[0.17em] text-zinc-400 sm:text-xs">AZPOLİMER İSTEHSALAT&nbsp; / &nbsp;XƏTT №02&nbsp; / &nbsp;İKİ-AGENTLİ SİSTEM</p>
            <h1 className="max-w-[760px] font-display text-[clamp(2.5rem,5vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.065em] text-white">Növbə dəyişəndə heç bir kritik risk itməsin.</h1>
            <p className="mt-5 max-w-[620px] text-sm leading-relaxed text-zinc-400 sm:text-base lg:text-lg">Növbə qeydlərini sübutlu təhvilə çevirin. Təkrarlanan risklər əvvəlki qeydlərlə yoxlanır, son qərarı operator təsdiqləyir.</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onEnter} className="focus-ring group inline-flex min-h-11 items-center justify-center gap-2.5 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-neutral-950 transition-colors hover:bg-neutral-200">
                Canlı Demoya Keç <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
              <button type="button" onClick={onStartMain} className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/20 bg-transparent px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-white/40 hover:bg-white/[0.04]">
                <ArrowDownRight size={16} className="text-zinc-400" aria-hidden="true" /> Əsas Ssenarini Başlat
              </button>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-zinc-400 sm:text-xs">
              <span className="inline-flex items-center gap-2"><Activity size={13} className="text-zinc-400" aria-hidden="true" /><span><b className="font-medium text-zinc-200">2 Agent:</b> Hazırlayıcı + Yalnız-Oxu Audit</span></span>
              <span className="inline-flex items-center gap-2"><Radar size={13} className="text-zinc-400" aria-hidden="true" />Çoxnövbəli Yaddaş</span>
              <span className="inline-flex items-center gap-2"><Check size={13} className="text-zinc-400" aria-hidden="true" /><span><b className="font-medium text-zinc-200">0 ERP İnteqrasiyası</b> — Sabahdan Tətbiq</span></span>
            </div>
          </section>

          <PipelinePreview />
        </div>

        <section className="mt-5 grid shrink-0 grid-cols-1 divide-y divide-white/10 border-t border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0" aria-label="Əsas imkanlar">
          {values.map(({ index, title, body }) => (
            <article key={index} className="grid grid-cols-[34px_1fr] gap-x-3 py-3 sm:px-4 sm:py-4 first:sm:pl-0 last:sm:pr-0">
              <span className="mono pt-0.5 text-[11px] tracking-wider text-zinc-400">{index}</span>
              <div className="min-w-0"><h2 className="text-xs font-semibold text-zinc-100 sm:text-sm">{title}</h2><p className="mt-1 text-[11px] leading-relaxed text-zinc-400 sm:text-xs">{body}</p></div>
            </article>
          ))}
        </section>
      </main>
      <footer className="flex shrink-0 items-center justify-between border-t border-white/10 px-6 py-2.5 text-[11px] text-zinc-400 sm:px-10 lg:px-14">
        <span>AzPolimer İstehsalat <span className="mx-1.5 text-zinc-700">/</span> Xətt №2</span><span className="mono tracking-wider">NÖVBƏLƏR ARASI DƏQİQLİK</span>
      </footer>
    </div>
  )
}
