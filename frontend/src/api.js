// Empty default → same-origin; the Vite dev server proxies /api/* to the backend
// (see vite.config.js). Set VITE_API_BASE only to bypass the proxy.
const BASE = import.meta.env.VITE_API_BASE || ''

async function req(path, options) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`${path} → ${res.status}`)
  return res.json()
}

export const getHealth = () => req('/api/health')
export const getHistory = () => req('/api/history')
export const getPresets = () => req('/api/presets')
export const analyze = (payload) =>
  req('/api/analyze', { method: 'POST', body: JSON.stringify(payload) })
export const transcribeAudio = (audio_base64, mime_type) =>
  req('/api/transcribe', { method: 'POST', body: JSON.stringify({ audio_base64, mime_type }) })
export const confirm = (payload) =>
  req('/api/confirm', { method: 'POST', body: JSON.stringify(payload) })
export const reset = () => req('/api/reset', { method: 'POST' })
