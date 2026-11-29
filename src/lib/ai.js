import { supabase } from './supabase'

const raw = (import.meta.env.VITE_AI_URL || '').trim()
const AI_URL = raw.startsWith('http') ? raw : `https://${raw}`

export async function askAI(payload) {
  const { data } = await supabase.auth.getSession()
  const res = await fetch(AI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token}`,
    },
    body: JSON.stringify(payload),
  })
  const out = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(out.error || `AI request failed (${res.status})`)
  return out
}