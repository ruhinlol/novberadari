import { useEffect, useState } from 'react'
import {
  Radar, ArrowRight, ArrowUpRight, Sun, Moon, Mic, Activity,
  ShieldCheck, FileText, Gauge, Factory, Lock, Sparkles,
} from 'lucide-react'

const VALUES = [
  { i: '01', icon: Radar, title: 'Çoxnövbəli Risk Radarı', body: 'Təkrarlanan nasazlıq əvvəlki növbələrlə avtomatik tutuşdurulur.' },
  { i: '02', icon: ShieldCheck, title: 'Aktiv Tamlıq Yoxlaması', body: 'Çatışmayan hissə və sifariş məlumatı dəqiqləşdirilir.' },
  { i: '03', icon: FileText, title: 'İnsan Təsdiqi + Rəsmi Akt', body: 'Təhvil yalnız operator təsdiqindən sonra yaddaşa yazılır.' },
]

const CSS = `
.nr-root { position: fixed; inset: 0; overflow-y: auto; font-family: 'Inter', system-ui, sans-serif; color: rgb(var(--fg)); background: rgb(var(--bg)); transition: background .5s ease, color .5s ease; }
.nr-root[data-theme="light"] {
  --bg: 237 242 251; --fg: 15 23 42; --muted: 71 85 105; --faint: 148 163 184;
  --card: 255 255 255; --card-op: 0.66; --brd: 255 255 255; --brd-op: 0.9; --hair: 15 23 42; --hair-op: 0.08;
  --accent: 2 132 199; --emerald: 5 150 105; --red: 220 38 38; --amber: 217 119 6;
  --ink-btn: 255 255 255;
  --shadow: 0 34px 60px -26px rgba(15,23,42,0.28), 0 10px 26px -14px rgba(15,23,42,0.14);
  --shadow-sm: 0 14px 30px -18px rgba(15,23,42,0.22);
  --blob1: rgba(56,189,248,0.5); --blob2: rgba(16,185,129,0.4); --blob3: rgba(129,140,248,0.32);
  --grid: rgba(15,23,42,0.04);
}
.nr-root[data-theme="dark"] {
  --bg: 7 11 20; --fg: 242 246 252; --muted: 159 176 198; --faint: 95 110 132;
  --card: 255 255 255; --card-op: 0.045; --brd: 255 255 255; --brd-op: 0.1; --hair: 255 255 255; --hair-op: 0.08;
  --accent: 56 189 248; --emerald: 52 211 153; --red: 248 113 113; --amber: 251 191 36;
  --ink-btn: 7 11 20;
  --shadow: 0 34px 70px -28px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.05);
  --shadow-sm: 0 18px 40px -22px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.04);
  --blob1: rgba(56,189,248,0.24); --blob2: rgba(16,185,129,0.2); --blob3: rgba(129,140,248,0.2);
  --grid: rgba(255,255,255,0.035);
}
.nr-bg { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
.nr-bg::after { content: ""; position: absolute; inset: 0; background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px); background-size: 48px 48px; mask-image: radial-gradient(ellipse 90% 80% at 50% 30%, #000 40%, transparent 85%); -webkit-mask-image: radial-gradient(ellipse 90% 80% at 50% 30%, #000 40%, transparent 85%); }
.nr-blob { position: absolute; border-radius: 50%; filter: blur(90px); will-change: transform; }
.b1 { width: 560px; height: 560px; background: var(--blob1); top: -14%; right: -6%; animation: fl1 20s ease-in-out infinite; }
.b2 { width: 520px; height: 520px; background: var(--blob2); bottom: -18%; left: -8%; animation: fl2 24s ease-in-out infinite; }
.b3 { width: 420px; height: 420px; background: var(--blob3); top: 32%; left: 34%; animation: fl3 28s ease-in-out infinite; }
@keyframes fl1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-40px,30px)} }
@keyframes fl2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(36px,-28px)} }
@keyframes fl3 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(20px,24px) scale(1.08)} }

.nr-wrap { position: relative; z-index: 1; min-height: 100vh; display: flex; flex-direction: column; }
.glass { background: rgb(var(--card) / var(--card-op)); backdrop-filter: blur(24px) saturate(150%); -webkit-backdrop-filter: blur(24px) saturate(150%); border: 1px solid rgb(var(--brd) / var(--brd-op)); box-shadow: var(--shadow); }
.hair { border-color: rgb(var(--hair) / var(--hair-op)); }
.mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
.disp { font-family: 'Space Grotesk', Inter, sans-serif; }
.txt-muted { color: rgb(var(--muted)); } .txt-faint { color: rgb(var(--faint)); }

.nr-chip { display:inline-flex; align-items:center; gap:8px; border:1px solid rgb(var(--hair)/var(--hair-op)); background: rgb(var(--card)/var(--card-op)); backdrop-filter: blur(12px); border-radius:999px; padding:7px 14px; font-size:12.5px; font-weight:600; color: rgb(var(--muted)); }
.tgl { display:inline-flex; align-items:center; justify-content:center; width:40px; height:40px; border-radius:12px; border:1px solid rgb(var(--hair)/var(--hair-op)); background: rgb(var(--card)/var(--card-op)); backdrop-filter: blur(12px); color: rgb(var(--fg)); cursor:pointer; transition: transform .15s ease, border-color .2s ease; }
.tgl:hover { transform: translateY(-1px); border-color: rgb(var(--accent)/0.5); }

.btn { display:inline-flex; align-items:center; justify-content:center; gap:9px; border-radius:14px; padding:14px 22px; font-size:15px; font-weight:650; cursor:pointer; transition: transform .15s ease, box-shadow .2s ease, background .2s ease; border:1px solid transparent; }
.btn-primary { background: rgb(var(--accent)); color: rgb(var(--ink-btn)); box-shadow: 0 10px 30px -8px rgb(var(--accent)/0.55); }
.btn-primary:hover { transform: translateY(-2px); box-shadow: 0 16px 40px -10px rgb(var(--accent)/0.65); }
.btn-ghost { background: rgb(var(--card)/var(--card-op)); backdrop-filter: blur(12px); border-color: rgb(var(--hair)/calc(var(--hair-op) + 0.06)); color: rgb(var(--fg)); }
.btn-ghost:hover { transform: translateY(-2px); border-color: rgb(var(--accent)/0.45); }

.pv-row { display:grid; grid-template-columns: 38px 1fr auto; align-items:center; gap:14px; padding:13px 0; }
.pv-ic { width:38px; height:38px; border-radius:11px; display:flex; align-items:center; justify-content:center; border:1px solid rgb(var(--hair)/var(--hair-op)); }
.pv-crit { border:1.5px solid rgb(var(--red)/0.55); background: rgb(var(--red)/0.08); border-radius:16px; padding:15px; }

.rise { opacity:0; transform: translateY(20px); animation: rise .8s cubic-bezier(.16,.8,.24,1) forwards; }
@keyframes rise { to { opacity:1; transform:none; } }
.float { animation: fl3 10s ease-in-out infinite; }

@media (max-width: 1024px) { .nr-blob { filter: blur(70px); } }
`

function Preview() {
  return (
    <div className="glass rise float" style={{ borderRadius: 26, padding: 'clamp(18px,2vw,26px)', animationDelay: '.15s' }}>
      <div className="flex items-start justify-between hair" style={{ borderBottomWidth: 1, paddingBottom: 16 }}>
        <div>
          <p className="mono txt-faint" style={{ fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase' }}>Əməliyyat axını · 04 mərhələ</p>
          <h3 className="disp" style={{ fontSize: 19, fontWeight: 600, marginTop: 6, letterSpacing: '-0.01em' }}>Növbə Təhvili</h3>
        </div>
        <span className="nr-chip" style={{ padding: '5px 11px', fontSize: 11 }}>
          <span style={{ width: 7, height: 7, borderRadius: 999, background: 'rgb(var(--emerald))', boxShadow: '0 0 8px rgb(var(--emerald))' }} /> Canlı
        </span>
      </div>

      <div style={{ marginTop: 6 }}>
        <div className="pv-row">
          <span className="pv-ic" style={{ color: 'rgb(var(--accent))' }}><Mic size={17} aria-hidden="true" /></span>
          <div><p style={{ fontSize: 14, fontWeight: 600 }}>Səs / mətn qeydi</p><p className="txt-muted" style={{ fontSize: 12, marginTop: 1 }}>Operatorun növbə qeydi · az-AZ STT</p></div>
          <span className="mono txt-faint" style={{ fontSize: 11, letterSpacing: '0.08em' }}>GİRİŞ</span>
        </div>
        <div className="pv-row hair" style={{ borderTopWidth: 1 }}>
          <span className="pv-ic mono" style={{ color: 'rgb(var(--accent))', fontSize: 12, fontWeight: 700 }}>01</span>
          <div><p style={{ fontSize: 14, fontWeight: 600 }}>Agent 1 · Təhvil Hazırlayıcı</p><p className="txt-muted" style={{ fontSize: 12, marginTop: 1 }}>Qeydi strukturlaşdırır, akt layihəsini qurur</p></div>
          <Activity size={16} style={{ color: 'rgb(var(--accent))' }} aria-hidden="true" />
        </div>
        <div className="pv-row hair" style={{ borderTopWidth: 1 }}>
          <span className="pv-ic mono" style={{ color: 'rgb(var(--emerald))', fontSize: 12, fontWeight: 700 }}>02</span>
          <div><p style={{ fontSize: 14, fontWeight: 600 }}>Agent 2 · Audit & Risk Radarı <span className="txt-faint" style={{ fontWeight: 500 }}>· yalnız oxu</span></p><p className="txt-muted" style={{ fontSize: 12, marginTop: 1 }}>Keçmiş növbələri və mənbə qeydlərini yoxlayır</p></div>
          <Radar size={16} style={{ color: 'rgb(var(--emerald))' }} aria-hidden="true" />
        </div>

        <div className="pv-crit" style={{ marginTop: 10 }}>
          <div className="flex items-start gap-3">
            <Gauge size={18} style={{ color: 'rgb(var(--red))', marginTop: 1, flexShrink: 0 }} aria-hidden="true" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="flex flex-wrap items-center justify-between" style={{ gap: 8 }}>
                <p className="disp" style={{ fontSize: 14.5, fontWeight: 600 }}>Ekstruder-02 · Kritik eskalasiya</p>
                <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: '#fff', background: 'rgb(var(--red))', borderRadius: 999, padding: '3px 9px' }}>YÜKSƏK RİSK</span>
              </div>
              <p className="txt-muted" style={{ fontSize: 12.5, marginTop: 5, lineHeight: 1.5 }}>Təkrarlanan müvəqqəti düzəliş — podşipnik yoxlanmalıdır.</p>
              <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 9 }}>
                <span className="mono txt-muted" style={{ fontSize: 11 }}>Növbə #101</span>
                <span className="mono txt-muted" style={{ fontSize: 11 }}>Növbə #102</span>
                <span className="mono" style={{ fontSize: 11, color: 'rgb(var(--red))', display: 'inline-flex', alignItems: 'center', gap: 5 }}><FileText size={11} aria-hidden="true" /> MT-EKS02</span>
              </div>
              <div className="flex items-center gap-2 hair" style={{ borderTopWidth: 1, marginTop: 11, paddingTop: 9, fontSize: 11.5, color: 'rgb(var(--muted))' }}>
                <ShieldCheck size={13} style={{ color: 'rgb(var(--emerald))' }} aria-hidden="true" /> İnsan təsdiqi tələb olunur
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LandingPage({ onEnter, onStartMain }) {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('nr-theme') || 'light' } catch { return 'light' }
  })
  useEffect(() => { try { localStorage.setItem('nr-theme', theme) } catch { /* ignore */ } }, [theme])
  const toggle = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))

  return (
    <div className="nr-root" data-theme={theme} style={{ colorScheme: theme }}>
      <style>{CSS}</style>
      <div className="nr-bg"><span className="nr-blob b1" /><span className="nr-blob b2" /><span className="nr-blob b3" /></div>

      <div className="nr-wrap">
        {/* Top bar */}
        <header className="flex items-center justify-between" style={{ padding: 'clamp(16px,2vw,24px) clamp(20px,5vw,56px)' }}>
          <div className="flex items-center gap-3">
            <span className="glass" style={{ width: 42, height: 42, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgb(var(--accent))' }}>
              <Radar size={21} aria-hidden="true" />
            </span>
            <span className="disp" style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.01em' }}>Növbə<span style={{ color: 'rgb(var(--accent))' }}>Radarı</span></span>
          </div>
          <div className="flex items-center gap-3">
            <span className="nr-chip" style={{ display: 'none' }} />
            <span className="nr-chip sm-hide"><Factory size={13} aria-hidden="true" /> Sənaye 4.0 Hakatonu 2026 · Çağırış 01</span>
            <button className="tgl" onClick={toggle} aria-label="Rejimi dəyiş" title={theme === 'light' ? 'Tünd rejim' : 'İşıqlı rejim'}>
              {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
            </button>
          </div>
        </header>

        {/* Main */}
        <main className="flex-1" style={{ width: '100%', maxWidth: 1440, margin: '0 auto', padding: 'clamp(8px,2vh,28px) clamp(20px,5vw,56px) 0', display: 'flex', flexDirection: 'column' }}>
          <div className="nr-hero" style={{ display: 'grid', gap: 'clamp(28px,4vw,64px)', alignItems: 'center', flex: 1 }}>
            {/* Left */}
            <section className="flex flex-col justify-center">
              <p className="mono rise txt-faint" style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', animationDelay: '0s' }}>
                AzPolimer İstehsalat&nbsp; / &nbsp;Xətt №02&nbsp; / &nbsp;İki-agentli sistem
              </p>
              <h1 className="disp rise" style={{ fontSize: 'clamp(2.4rem,5vw,4.9rem)', fontWeight: 700, lineHeight: 0.99, letterSpacing: '-0.045em', marginTop: 20, maxWidth: 760, animationDelay: '.06s' }}>
                Növbə dəyişəndə heç bir <span style={{ color: 'rgb(var(--accent))' }}>kritik risk</span> itməsin.
              </h1>
              <p className="rise txt-muted" style={{ fontSize: 'clamp(15px,1.4vw,19px)', lineHeight: 1.55, marginTop: 22, maxWidth: 580, animationDelay: '.12s' }}>
                Növbə qeydlərini sübutlu təhvilə çevirin. Təkrarlanan risklər əvvəlki qeydlərlə yoxlanır — son qərarı operator təsdiqləyir.
              </p>

              <div className="rise flex flex-wrap items-center" style={{ gap: 14, marginTop: 30, animationDelay: '.18s' }}>
                <button className="btn btn-primary" onClick={onStartMain}>
                  <Sparkles size={17} aria-hidden="true" /> Əsas Ssenarini Başlat <ArrowRight size={17} aria-hidden="true" />
                </button>
                <button className="btn btn-ghost" onClick={onEnter}>
                  <ArrowUpRight size={17} style={{ color: 'rgb(var(--accent))' }} aria-hidden="true" /> Boş Tətbiqə Keç
                </button>
              </div>

              <div className="rise flex flex-wrap hair" style={{ gap: '10px 22px', marginTop: 32, paddingTop: 20, borderTopWidth: 1, animationDelay: '.24s' }}>
                <span className="flex items-center gap-2 txt-muted" style={{ fontSize: 12.5 }}><Activity size={14} style={{ color: 'rgb(var(--accent))' }} aria-hidden="true" /><b style={{ fontWeight: 600, color: 'rgb(var(--fg))' }}>2 Agent</b> · İcra + yalnız-oxu audit</span>
                <span className="flex items-center gap-2 txt-muted" style={{ fontSize: 12.5 }}><Lock size={14} style={{ color: 'rgb(var(--emerald))' }} aria-hidden="true" /> Lokal on-premise rejim</span>
                <span className="flex items-center gap-2 txt-muted" style={{ fontSize: 12.5 }}><ShieldCheck size={14} style={{ color: 'rgb(var(--amber))' }} aria-hidden="true" /><b style={{ fontWeight: 600, color: 'rgb(var(--fg))' }}>0 ERP</b> — sabahdan tətbiq</span>
              </div>
            </section>

            {/* Right */}
            <Preview />
          </div>

          {/* Value cards */}
          <section className="nr-values" style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(3, 1fr)', margin: 'clamp(22px,3vh,40px) 0 clamp(16px,2vh,26px)' }}>
            {VALUES.map(({ i, icon: Icon, title, body }, idx) => (
              <article key={i} className="glass rise" style={{ borderRadius: 18, padding: '18px 20px', animationDelay: `${0.3 + idx * 0.07}s` }}>
                <div className="flex items-center justify-between">
                  <span style={{ width: 34, height: 34, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgb(var(--accent))', border: '1px solid rgb(var(--hair)/var(--hair-op))' }}><Icon size={17} aria-hidden="true" /></span>
                  <span className="mono txt-faint" style={{ fontSize: 11, letterSpacing: '0.12em' }}>{i}</span>
                </div>
                <h2 className="disp" style={{ fontSize: 15, fontWeight: 600, marginTop: 14 }}>{title}</h2>
                <p className="txt-muted" style={{ fontSize: 12.5, lineHeight: 1.5, marginTop: 6 }}>{body}</p>
              </article>
            ))}
          </section>
        </main>

        <footer className="flex items-center justify-between txt-faint" style={{ padding: '14px clamp(20px,5vw,56px)', fontSize: 11.5 }}>
          <span>AzPolimer İstehsalat <span style={{ opacity: 0.5, margin: '0 6px' }}>/</span> Xətt №2</span>
          <span className="mono" style={{ letterSpacing: '0.08em' }}>NÖVBƏLƏR ARASI DƏQİQLİK</span>
        </footer>
      </div>

      {/* responsive tweaks */}
      <style>{`
        @media (min-width: 1024px) { .nr-root { overflow: hidden; } .nr-hero { grid-template-columns: 1.12fr 0.88fr; } }
        @media (max-width: 1023px) { .nr-hero { grid-template-columns: 1fr; } .nr-values { grid-template-columns: 1fr !important; } .sm-hide { display: none !important; } }
      `}</style>
    </div>
  )
}
