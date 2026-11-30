import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus, FileText, Loader2, ArrowUpRight, Trash2, AlertTriangle, Users, CheckCircle2,
} from 'lucide-react'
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
  const [notice, setNotice] = useState('')

  // Delete dialog
  const [target, setTarget] = useState(null)
  const [stats, setStats] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function load() {
    const [t, c] = await Promise.all([
      supabase
        .from('tests')
        .select('id, title, status, created_at, class_id, classes(name), questions(count)')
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

  async function openDelete(t) {
    setTarget(t)
    setStats(null)
    setDeleteError('')
    const [students, subs, awaiting] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('class_id', t.class_id),
      supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('test_id', t.id),
      supabase
        .from('answers')
        .select('id, submissions!inner(test_id)', { count: 'exact', head: true })
        .eq('submissions.test_id', t.id)
        .eq('approved', false),
    ])
    const err = students.error || subs.error || awaiting.error
    if (err) return setDeleteError(err.message)
    setStats({ students: students.count ?? 0, submitted: subs.count ?? 0, awaiting: awaiting.count ?? 0 })
  }

  function closeDelete() {
    if (deleting) return
    setTarget(null)
    setStats(null)
    setDeleteError('')
  }

  async function confirmDelete() {
    setDeleting(true)
    setDeleteError('')
    const { data, error } = await supabase.rpc('archive_and_delete_test', { p_test: target.id })
    if (error) {
      setDeleteError(error.message)
      setDeleting(false)
      return
    }

    // Remove the answer photos from storage (the scores are already saved)
    const paths = data?.photo_paths ?? []
    for (let i = 0; i < paths.length; i += 100) {
      await supabase.storage.from('answer-photos').remove(paths.slice(i, i + 100))
    }

    setNotice(`"${target.title}" was deleted. Its scores are kept in Results, under Deleted tests.`)
    setTarget(null)
    setStats(null)
    setDeleting(false)
    await load()
  }

  const notAll = stats && stats.submitted < stats.students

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
      {notice && (
        <p className="animate-fade-up mt-4 flex items-start gap-2 rounded-xl bg-cornflower-light p-3 text-sm text-ink">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-cornflower-dark" /> {notice}
        </p>
      )}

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

              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  openDelete(t)
                }}
                title="Delete test"
                aria-label={`Delete ${t.title}`}
                className="absolute bottom-3 right-3 rounded-lg p-2 text-ink/30 transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={18} />
              </button>
            </Link>
          ))}
        </div>
      )}

      {/* Delete dialog */}
      {target && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
          onClick={closeDelete}
        >
          <div
            className="animate-pop w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <Trash2 size={24} />
            </div>
            <h2 className="mt-3 text-2xl font-bold text-ink">Delete "{target.title}"?</h2>

            {!stats && !deleteError && (
              <div className="mt-4 flex justify-center text-cornflower">
                <Loader2 className="animate-spin" size={22} />
              </div>
            )}

            {stats && (
              <div className="mt-3 space-y-3 text-sm text-ink/80">
                <p className="flex items-center gap-2 rounded-xl bg-paper p-3">
                  <Users size={16} className="shrink-0 text-cornflower-dark" />
                  {stats.submitted} of {stats.students} students have submitted.
                </p>

                {stats.awaiting > 0 ? (
                  <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-700">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    {stats.awaiting} written answer{stats.awaiting > 1 ? 's are' : ' is'} not approved yet. Finish marking them
                    on the Marking page first, so no marks are lost.
                  </p>
                ) : (
                  <>
                    {notAll && (
                      <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-amber-800">
                        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                        {stats.students - stats.submitted} student{stats.students - stats.submitted > 1 ? 's have' : ' has'} not
                        submitted. They will be recorded as not submitted.
                      </p>
                    )}
                    <p>
                      The scores stay in <strong>Results</strong> under Deleted tests. The questions, marking schemes, answers and
                      photos are removed for good, and students will no longer see this test.
                    </p>
                  </>
                )}
              </div>
            )}

            {deleteError && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{deleteError}</p>}

            <div className="mt-5 flex gap-3">
              <button
                onClick={closeDelete}
                disabled={deleting}
                className="flex-1 rounded-xl border border-ink/20 px-4 py-3 font-semibold text-ink transition hover:bg-paper-dark disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={!stats || stats.awaiting > 0 || deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-40"
              >
                {deleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                Delete test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}