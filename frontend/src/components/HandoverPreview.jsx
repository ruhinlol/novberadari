import { useState } from 'react'

// Very small, safe markdown → HTML for the handover act preview (headings, tables, lists, bold).
function renderMd(md) {
  const lines = md.split('\n')
  const html = []
  let inTable = false
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i]
    const bold = (s) => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    if (l.startsWith('|')) {
      const cells = l.split('|').slice(1, -1).map((c) => c.trim())
      if (cells.every((c) => /^-+$/.test(c))) continue
      const isHeader = !inTable
      if (!inTable) {
        html.push('<table class="w-full border-collapse text-xs my-2">')
        inTable = true
      }
      const tag = isHeader ? 'th' : 'td'
      html.push(
        '<tr>' +
          cells
            .map(
              (c) =>
                `<${tag} class="border border-line px-2 py-1 text-left ${
                  isHeader ? 'bg-muted font-semibold' : ''
                }">${bold(c)}</${tag}>`
            )
            .join('') +
          '</tr>'
      )
      continue
    }
    if (inTable) {
      html.push('</table>')
      inTable = false
    }
    if (l.startsWith('# ')) html.push(`<h3 class="text-lg font-bold mt-1 mb-2">${bold(l.slice(2))}</h3>`)
    else if (l.startsWith('## ')) html.push(`<h4 class="text-sm font-bold uppercase text-mutedfg mt-3 mb-1">${bold(l.slice(3))}</h4>`)
    else if (l.startsWith('- ')) html.push(`<li class="ml-4 list-disc text-sm">${bold(l.slice(2))}</li>`)
    else if (l.trim()) html.push(`<p class="text-sm my-1">${bold(l)}</p>`)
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
    } catch {
      /* clipboard blocked */
    }
  }

  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(
      `<html><head><title>Növbə Təhvil Aktı</title></head><body style="font-family:Inter,sans-serif;padding:32px;max-width:800px;margin:auto">${renderMd(
        md
      )}</body></html>`
    )
    w.document.close()
    w.print()
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">📄 Növbə Təhvil Aktı</h2>
        <div className="flex gap-2">
          <button onClick={copy} className="cursor-pointer rounded-lg border border-line bg-muted px-3 py-1.5 text-xs font-semibold hover:border-accent">
            {copied ? '✓ Kopyalandı' : 'Kopyala'}
          </button>
          <button onClick={print} className="cursor-pointer rounded-lg border border-line bg-muted px-3 py-1.5 text-xs font-semibold hover:border-accent">
            Çap et
          </button>
          <button onClick={() => setOpen((o) => !o)} className="cursor-pointer rounded-lg border border-line bg-muted px-3 py-1.5 text-xs font-semibold hover:border-accent">
            {open ? 'Gizlət' : 'Göstər'}
          </button>
        </div>
      </div>
      {open && (
        <div
          className="mt-4 max-h-[420px] overflow-auto rounded-xl border border-line bg-bg p-4"
          dangerouslySetInnerHTML={{ __html: renderMd(md) }}
        />
      )}
    </section>
  )
}
