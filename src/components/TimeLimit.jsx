import { useEffect, useState } from 'react'
import { Timer, Loader2, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'

const presets = [15, 30, 45, 60, 90]

export default function TimeLimit({ testId, value, onSaved }) {
  const [minutes, setMinutes] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => setMinutes(value ?? ''), [value])

  async function save() {
    const n = parseInt(minutes)
    const next = Number.isFinite(n) && n >= 1 ? Math.min(n, 600) : null
    setSaving(true)
    setError('')
    const { error } = await supabase.from('tests').update({ duration_minutes: next }).eq('id', testId)
    if (error) setError(error.message)
    else {
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
      await onSaved?.()
    }
    setSaving(false)
  }

  return (
    <div className="animate-fade-up mt-4 rounded-2xl border border-ink/10 bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-cornflower">
          <Timer size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">Time limit</p>
          <p className="text-xs text-ink/50">
            The clock starts when a student presses Start. Leave empty for no limit.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="1"
            max="600"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            placeholder="None"
            className="w-24 rounded-xl border border-ink/15 px-3 py-2 text-center outline-none focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
          />
          <span className="text-sm text-ink/60">min</span>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-paper transition hover:bg-ink-soft disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {presets.map((p) => (
          <button
            key={p}
            onClick={() => setMinutes(p)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              Number(minutes) === p ? 'bg-cornflower text-ink' : 'bg-paper-dark text-ink/60 hover:bg-cornflower-light'
            }`}
          >
            {p} min
          </button>
        ))}
      </div>

      {error && <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-600">{error}</p>}
    </div>
  )
}