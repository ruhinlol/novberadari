const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

async function req(path, options) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`${path} → ${res.status}`)
  return res.json()
}

export const getHistory = () => req('/api/history')
export const getPresets = () => req('/api/presets')
export const analyze = (payload) =>
  req('/api/analyze', { method: 'POST', body: JSON.stringify(payload) })
export const confirm = (payload) =>
  req('/api/confirm', { method: 'POST', body: JSON.stringify(payload) })
