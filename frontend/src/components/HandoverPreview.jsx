import { useState } from 'react'
import { ScrollText, Copy, Check, Printer, Eye, EyeOff } from 'lucide-react'
import { Panel, Button } from './ui'

// Backend markdown may carry status emoji (🔴🟡🟢); strip them — the text label stays.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}]/gu

// Small, safe markdown → HTML for the handover act preview (headings, tables, lists, bold).
function renderMd(md) {
  const lines = md.replace(EMOJI, '').split('\n')
  const html = []
  let inTable = false
  const bold = (s) => s.replace(/\*\*(.+?)\*\*/g, '<strong class="text-fg font-semibold">$1</strong>')
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (l.startsWith('|')) {
      const cells = l.split('|').slice(1, -1).map((c) => c.trim())
      if (cells.every((c) => /^-+$/.test(c))) continue
      const isHeader = !inTable
      if (!inTable) { html.push('<table class="w-full border-collapse text-xs my-3">'); inTable = true }
      const tag = isHeader ? 'th' : 'td'
      html.push('<tr>' + cells.map((c) =>
        `<${tag} class="border border-line px-2.5 py-1.5 text-left ${isHeader ? 'bg-surface-3 font-semibold text-fg' : 'text-muted'}">${bold(c)}</${tag}>`
      ).join('') + '</tr>')
      continue
    }
    if (inTable) { html.push('</table>'); inTable = false }
    if (l.startsWith('# ')) html.push(`<h3 class="font-display text-lg font-bold text-fg mt-1 mb-2">${bold(l.slice(2))}</h3>`)
    else if (l.startsWith('## ')) html.push(`<h4 class="text-xs font-bold uppercase tracking-wide text-faint mt-4 mb-1">${bold(l.slice(3))}</h4>`)
    else if (l.startsWith('- ')) html.push(`<li class="ml-4 list-disc text-sm text-muted">${bold(l.slice(2))}</li>`)
    else if (l.trim()) html.push(`<p class="text-sm text-muted my-1">${bold(l)}</p>`)
  }
  if (inTable) html.push('</table>')
  return html.join('')
}

export default function HandoverPreview({ md }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(md)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard blocked */ }
  }

  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(
      `<html lang="az"><head><meta charset="utf-8"><title>Növbə Təhvil Aktı</title>
      <style>body{font-family:Inter,Arial,sans-serif;padding:40px;max-width:820px;margin:auto;color:#111;line-height:1.5}
      table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #ccc;padding:6px 10px;text-align:left;font-size:13px}
      h3{font-size:20px}h4{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#666;margin:18px 0 4px}</style>
      </head><body>${renderMd(md)}</body></html>`
    )
    w.document.close()
    w.print()
  }

  return (
    <Panel className="p-6 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-fg">
          <ScrollText size={18} className="text-active" aria-hidden="true" /> Növbə Təhvil Aktı
        </h2>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={copy} icon={copied ? Check : Copy} className="px-3 py-2 text-xs">
            {copied ? 'Kopyalandı' : 'Kopyala'}
          </Button>
          <Button variant="ghost" onClick={print} icon={Printer} className="px-3 py-2 text-xs">Çap et</Button>
          <Button variant="ghost" onClick={() => setOpen((o) => !o)} icon={open ? EyeOff : Eye} className="px-3 py-2 text-xs">
            {open ? 'Gizlət' : 'Göstər'}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="mt-4 max-h-[440px] overflow-auto rounded-xl border border-line bg-surface-1 p-5"
          dangerouslySetInnerHTML={{ __html: renderMd(md) }} />
      ) : (
        <p className="mt-3 text-xs text-muted">Rəsmi təhvil aktını önizləmək, kopyalamaq və ya çap etmək üçün “Göstər” düyməsini seçin.</p>
      )}
    </Panel>
  )
}
