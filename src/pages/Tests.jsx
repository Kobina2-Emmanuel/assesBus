import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, FileText, Loader2, ArrowUpRight } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Tests() {
  const navigate = useNavigate()
  const [tests, setTests] = useState([])
  const [classes, setClasses] = useState([])
  const [title, setTitle] = useState('')
  const [classId, setClassId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const [t, c] = await Promise.all([
      supabase
        .from('tests')
        .select('id, title, status, created_at, classes(name), questions(count)')
        .order('created_at', { ascending: false }),
      supabase.from('classes').select('id, name').order('name'),
    ])
    if (t.error || c.error) setError((t.error || c.error).message)
    else {
      setTests(t.data)
      setClasses(c.data)
      setClassId((prev) => prev || c.data[0]?.id || '')
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function create(e) {
    e.preventDefault()
    if (!title.trim() || !classId) {
      setError('Add a title and choose a class.')
      return
    }
    setSaving(true)
    setError('')
    const { data, error } = await supabase
      .from('tests')
      .insert({ title: title.trim(), class_id: classId })
      .select('id')
      .single()
    if (error) {
      setError(error.message)
      setSaving(false)
      return
    }
    navigate(`/tests/${data.id}`)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="animate-fade-up">
        <p className="text-sm font-semibold uppercase tracking-widest text-cornflower-dark">Assessments</p>
        <h1 className="mt-1 text-4xl font-bold text-ink">Tests</h1>
        <p className="mt-2 text-ink/60">Build a test, add questions, then publish it to a class.</p>
      </div>

      <form onSubmit={create} className="animate-fade-up mt-6 flex flex-col gap-2 sm:flex-row">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Test title, e.g. Week 3 Quiz"
          className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
        />
        <select
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          className="rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
        >
          {classes.length === 0 && <option value="">Create a class first</option>}
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          New test
        </button>
      </form>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : tests.length === 0 ? (
        <div className="animate-fade-up mt-10 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cornflower-light text-cornflower-dark">
            <FileText size={28} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">No tests yet</h2>
          <p className="mt-1 text-ink/60">Give your first test a title above.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {tests.map((t, i) => (
            <Link
              key={t.id}
              to={`/tests/${t.id}`}
              style={{ animationDelay: `${i * 60}ms` }}
              className="animate-fade-up group relative block overflow-hidden rounded-2xl border border-ink/10 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cornflower hover:shadow-xl hover:shadow-cornflower/20"
            >
              <ArrowUpRight size={20} className="absolute right-4 top-4 text-ink/40 transition group-hover:text-ink" />
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                  t.status === 'published' ? 'bg-cornflower text-ink' : 'bg-paper-dark text-ink/70'
                }`}
              >
                {t.status === 'published' ? 'Published' : 'Draft'}
              </span>
              <h3 className="mt-3 pr-6 text-xl font-semibold text-ink">{t.title}</h3>
              <p className="mt-1 text-sm text-ink/60">
                {t.classes?.name} · {t.questions?.[0]?.count ?? 0} questions
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}