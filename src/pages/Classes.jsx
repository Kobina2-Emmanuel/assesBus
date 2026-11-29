import { useEffect, useState } from 'react'
import { Plus, Users, ArrowUpRight, Loader2, School } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

export default function Classes() {
  const [classes, setClasses] = useState([])
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const { data, error } = await supabase
      .from('classes')
      .select('id, name, created_at, students(count)')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setClasses(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function addClass(e) {
  e.preventDefault()
  const clean = name.trim()
  if (!clean) {
    setError('Type a class name first.')
    return
  }
  setSaving(true)
  setError('')

  const { data: userData } = await supabase.auth.getUser()
  console.log('Logged in as:', userData?.user?.email)

  const { data, error } = await supabase.from('classes').insert({ name: clean }).select()
  console.log('Insert result:', data, error)

  if (error) setError(`${error.message}${error.code ? ` (code ${error.code})` : ''}`)
  else {
    setName('')
    await load()
  }
  setSaving(false)
}

  return (
    <div className="mx-auto max-w-5xl">
      <div className="animate-fade-up flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-cornflower-dark">Your space</p>
          <h1 className="mt-1 text-4xl font-bold text-ink">Classes</h1>
          <p className="mt-2 text-ink/60">Create a class, then add your students to it.</p>
        </div>

        <form onSubmit={addClass} className="flex w-full gap-2 md:w-auto">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. 3 Agric 1"
            className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20 md:w-64"
          />
          <button
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft active:translate-y-0 disabled:opacity-70"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
            <span className="hidden sm:inline">Add class</span>
          </button>
        </form>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : classes.length === 0 ? (
        <div className="animate-fade-up mt-12 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cornflower-light text-cornflower-dark">
            <School size={28} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">No classes yet</h2>
          <p className="mt-1 text-ink/60">Type a class name above and press Add class.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {classes.map((c, i) => (
            <Link to={`/classes/${c.id}`} key={c.id}>
              <div
                style={{ animationDelay: `${i * 60}ms` }}
                className="animate-fade-up group relative cursor-pointer overflow-hidden rounded-2xl border border-ink/10 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cornflower hover:shadow-xl hover:shadow-cornflower/20"
              >
                <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-cornflower-light transition-transform duration-500 group-hover:scale-150" />
                <ArrowUpRight
                  size={20}
                  className="absolute right-4 top-4 text-ink/40 transition group-hover:text-ink"
                />
                <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-cornflower">
                  <School size={22} />
                </div>
                <h3 className="relative mt-4 text-xl font-semibold text-ink">{c.name}</h3>
                <p className="relative mt-1 flex items-center gap-1.5 text-sm text-ink/60">
                  <Users size={15} />
                  {c.students?.[0]?.count ?? 0} students
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}