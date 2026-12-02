import { useEffect, useState } from 'react'
import { ScrollText, Copy, Check, Printer, X } from 'lucide-react'
import { Button } from './ui'

// Backend markdown may carry status emoji (🔴🟡🟢); strip them — the text label stays.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}]/gu

// Small, safe markdown → HTML for the handover act (headings, tables, lists, bold).
function renderMd(md) {
  const lines = (md || '').replace(EMOJI, '').split('\n')
  const html = []
  let inTable = false
  const escapeHtml = (s) => s.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]))
  const bold = (s) => escapeHtml(s).replace(/\*\*(.+?)\*\*/g, '<strong class="text-fg font-semibold">$1</strong>')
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

export default function HandoverModal({ md, open, onClose, onChange }) {
  const [copied, setCopied] = useState(false)
  const [draftMd, setDraftMd] = useState(md || '')
  const [editing, setEditing] = useState(false)

  useEffect(() => setDraftMd(md || ''), [md])
  useEffect(() => { if (open) setEditing(false) }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const copy = async () => {
    try { await navigator.clipboard.writeText(draftMd); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* blocked */ }
  }
  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(
      `<html lang="az"><head><meta charset="utf-8"><title>Növbə Təhvil Aktı</title>
      <style>body{font-family:Inter,Arial,sans-serif;padding:40px;max-width:820px;margin:auto;color:#111;line-height:1.5}
      table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #ccc;padding:6px 10px;text-align:left;font-size:13px}
      h3{font-size:20px}h4{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#666;margin:18px 0 4px}</style>
      </head><body>${renderMd(draftMd)}</body></html>`
    )
    w.document.close(); w.print()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Növbə Təhvil Aktı">
      <button className="absolute inset-0 bg-black/70 backdrop-blur-sm" aria-label="Bağla" onClick={onClose} />
      <div className="relative flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-line bg-surface-1 shadow-panel animate-fade-up">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-fg">
            <ScrollText size={18} className="text-active" aria-hidden="true" /> Növbə Təhvil Aktı
          </h2>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setEditing((value) => !value)} className="px-3 py-2 text-xs">
              {editing ? 'Önizləmə' : 'Redaktə et'}
            </Button>
            <Button variant="ghost" onClick={copy} icon={copied ? Check : Copy} className="px-3 py-2 text-xs">{copied ? 'Kopyalandı' : 'Kopyala'}</Button>
            <Button variant="ghost" onClick={print} icon={Printer} className="px-3 py-2 text-xs">Çap et</Button>
            <Button variant="ghost" onClick={onClose} icon={X} className="px-3 py-2 text-xs" aria-label="Bağla">Bağla</Button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-6">
          {editing ? (
            <textarea value={draftMd} onChange={(event) => { setDraftMd(event.target.value); onChange?.(event.target.value) }}
              className="ctrl focus-ring h-full min-h-[45vh] w-full resize-none font-mono text-sm leading-relaxed"
              aria-label="Növbə təhvil aktını redaktə et" />
          ) : (
            <div dangerouslySetInnerHTML={{ __html: renderMd(draftMd) }} />
          )}
        </div>
      </div>
    </div>
  )
}
