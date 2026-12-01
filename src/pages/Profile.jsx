import { useEffect, useState } from 'react'
import { Loader2, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'

const inputCls =
  'w-full rounded-lg border border-ink/20 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/25'

export default function Profile() {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? '')
      setName(data.user?.user_metadata?.full_name ?? '')
    })
  }, [])

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    const updates = { data: { full_name: name.trim() } }
    if (password) updates.password = password
    const { error } = await supabase.auth.updateUser(updates)
    if (error) setError(error.message)
    else {
      setMessage('Saved.')
      setPassword('')
    }
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-4xl font-bold text-ink">Profile</h1>
      <p className="mt-2 text-ink/60">Your details as a teacher.</p>

      <form onSubmit={save} className="mt-8 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Email</label>
          <input value={email} disabled className={`${inputCls} bg-paper-dark text-ink/60`} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Full name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">New password</label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Leave empty to keep your current password"
            className={inputCls}
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {message && (
          <p className="flex items-center gap-2 rounded-lg bg-cornflower-light p-3 text-sm text-ink">
            <Check size={16} /> {message}
          </p>
        )}

        <button
          disabled={busy}
          className="flex items-center gap-2 rounded-lg bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink-soft disabled:opacity-60"
        >
          {busy && <Loader2 size={18} className="animate-spin" />}
          Save changes
        </button>
      </form>
    </div>
  )
}