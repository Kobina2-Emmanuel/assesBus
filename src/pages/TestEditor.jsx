import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, Plus, Trash2, Loader2, Eye, EyeOff, CheckCircle2, ListChecks, PenLine, FileDown
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import MathText from '../components/MathText'
import AIGenerator from '../components/AIGenerator'
import TheoryBuilder from '../components/TheoryBuilder'
import TimeLimit from '../components/TimeLimit'

const letters = ['A', 'B', 'C', 'D']
const emptyForm = { body: '', options: ['', '', '', ''], correct: 0, marks: 1 }
const kindLabel = { objective: 'Objective', theory: 'Theory', worked: 'Worked example' }

export default function TestEditor() {
  const { id } = useParams()
  const [test, setTest] = useState(null)
  const [questions, setQuestions] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [tab, setTab] = useState('objective')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const [t, q] = await Promise.all([
      supabase.from('tests').select('id, title, status, duration_minutes, classes(name)').eq('id', id).single(),
      supabase.from('questions').select('*').eq('test_id', id).order('position'),
    ])
    if (t.error || q.error) setError((t.error || q.error).message)
    else {
      setTest(t.data)
      setQuestions(q.data)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  function setOption(i, value) {
    setForm((f) => ({ ...f, options: f.options.map((o, idx) => (idx === i ? value : o)) }))
  }

  async function addQuestion(e) {
    e.preventDefault()
    setError('')
    if (!form.body.trim()) return setError('Write the question first.')
    if (form.options.some((o) => !o.trim())) return setError('Fill in all four options.')

    setSaving(true)
    const nextPosition = Math.max(0, ...questions.map((q) => q.position)) + 1
    const { error } = await supabase.from('questions').insert({
      test_id: id,
      position: nextPosition,
      kind: 'objective',
      body: form.body.trim(),
      options: form.options.map((o) => o.trim()),
      correct_answer: String(form.correct),
      max_marks: Number(form.marks) || 1,
    })
    if (error) setError(error.message)
    else {
      setForm(emptyForm)
      await load()
    }
    setSaving(false)
  }

  async function removeQuestion(q) {
    if (!window.confirm('Delete this question?')) return
    const { error } = await supabase.from('questions').delete().eq('id', q.id)
    if (error) setError(error.message)
    else await load()
  }

  async function togglePublish() {
    setError('')
    const publishing = test.status !== 'published'
    if (publishing && questions.length === 0) return setError('Add at least one question before publishing.')
    const { error } = await supabase
      .from('tests')
      .update({ status: publishing ? 'published' : 'draft' })
      .eq('id', id)
    if (error) setError(error.message)
    else await load()
  }

  if (loading) {
    return (
      <div className="mt-20 flex justify-center text-cornflower">
        <Loader2 className="animate-spin" size={28} />
      </div>
    )
  }

  if (!test) {
    return (
      <div className="mx-auto max-w-5xl">
        <Link to="/tests" className="text-cornflower-dark hover:underline">Back to tests</Link>
        <p className="mt-4 text-ink/70">{error || 'Test not found.'}</p>
      </div>
    )
  }

  const totalMarks = questions.reduce((sum, q) => sum + Number(q.max_marks), 0)
  const published = test.status === 'published'
  const nextPosition = Math.max(0, ...questions.map((q) => q.position)) + 1

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/tests" className="animate-fade-up inline-flex items-center gap-2 text-sm font-medium text-ink/60 transition hover:text-ink">
        <ArrowLeft size={16} /> All tests
      </Link>

      <div className="animate-fade-up mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-bold text-ink">{test.title}</h1>
          <p className="mt-2 text-ink/60">
            {test.classes?.name} · {questions.length} questions · {totalMarks} marks
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/tests/${id}/print`}
            target="_blank"
            className="flex items-center justify-center gap-2 rounded-xl border border-ink/20 bg-white px-5 py-3 font-semibold text-ink transition hover:-translate-y-0.5 hover:border-cornflower"
          >
            <FileDown size={18} /> Download PDF
          </Link>
          <button
            onClick={togglePublish}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition hover:-translate-y-0.5 ${
              published ? 'border border-ink/20 bg-white text-ink' : 'bg-cornflower text-ink hover:bg-cornflower-dark'
            }`}
          >
            {published ? <EyeOff size={18} /> : <Eye size={18} />}
            {published ? 'Unpublish' : 'Publish to class'}
          </button>
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <TimeLimit testId={id} value={test.duration_minutes} onSaved={load} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Left column: builders */}
        <div className="space-y-6">
          <div className="flex gap-2 rounded-xl bg-paper-dark p-1">
            <button
              onClick={() => setTab('objective')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                tab === 'objective' ? 'bg-ink text-paper shadow' : 'text-ink/60 hover:text-ink'
              }`}
            >
              <ListChecks size={16} /> Objective
            </button>
            <button
              onClick={() => setTab('written')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                tab === 'written' ? 'bg-ink text-paper shadow' : 'text-ink/60 hover:text-ink'
              }`}
            >
              <PenLine size={16} /> Theory and worked
            </button>
          </div>

          {tab === 'objective' ? (
            <>
              <AIGenerator testId={id} nextPosition={nextPosition} onAdded={load} />

              <form onSubmit={addQuestion} className="animate-fade-up h-fit space-y-3 rounded-2xl border border-ink/10 bg-white p-5">
                <h2 className="text-lg font-semibold text-ink">Add an objective question</h2>

                <textarea
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  rows={3}
                  placeholder="Question. Use $...$ for maths, e.g. Solve $x^2 - 5x + 6 = 0$"
                  className="w-full rounded-xl border border-ink/15 px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
                />

                {form.body.trim() && (
                  <div className="rounded-xl bg-paper p-3 text-ink">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-ink/40">Preview</p>
                    <MathText text={form.body} />
                  </div>
                )}

                <div className="space-y-2">
                  {form.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, correct: i })}
                        title="Mark as correct answer"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-bold transition ${
                          form.correct === i ? 'bg-cornflower text-ink' : 'bg-paper-dark text-ink/60 hover:bg-cornflower-light'
                        }`}
                      >
                        {letters[i]}
                      </button>
                      <input
                        value={opt}
                        onChange={(e) => setOption(i, e.target.value)}
                        placeholder={`Option ${letters[i]}`}
                        className="min-w-0 flex-1 rounded-xl border border-ink/15 px-4 py-2.5 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
                      />
                    </div>
                  ))}
                  <p className="text-xs text-ink/50">Tap a letter to mark the correct answer.</p>
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-sm text-ink/70" htmlFor="marks">Marks</label>
                  <input
                    id="marks"
                    type="number"
                    min="1"
                    value={form.marks}
                    onChange={(e) => setForm({ ...form, marks: e.target.value })}
                    className="w-20 rounded-xl border border-ink/15 px-3 py-2 outline-none focus:border-cornflower"
                  />
                  <button
                    disabled={saving}
                    className="ml-auto flex items-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
                  >
                    {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                    Add question
                  </button>
                </div>
              </form>
            </>
          ) : (
            <TheoryBuilder testId={id} nextPosition={nextPosition} onAdded={load} />
          )}
        </div>

        {/* Right column: question list */}
        <div className="space-y-3">
          {questions.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-ink/15 bg-white/60 p-8 text-center text-ink/60">
              No questions yet. Add your first one.
            </div>
          ) : (
            questions.map((q, i) => (
              <div key={q.id} className="animate-fade-up rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-cornflower">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 text-ink">
                    <span className="mb-1 inline-block rounded-full bg-paper-dark px-2.5 py-0.5 text-xs font-semibold text-ink/70">
                      {kindLabel[q.kind] ?? q.kind}
                    </span>
                    <div>
                      <MathText text={q.body} />
                    </div>

                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {q.options.map((o, idx) => {
                          const right = String(idx) === q.correct_answer
                          return (
                            <li
                              key={idx}
                              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                                right ? 'bg-cornflower-light font-medium' : 'bg-paper'
                              }`}
                            >
                              <span className="font-semibold">{letters[idx]}.</span>
                              <MathText text={o} />
                              {right && <CheckCircle2 size={16} className="ml-auto shrink-0 text-cornflower-dark" />}
                            </li>
                          )
                        })}
                      </ul>
                    )}

                    {q.marking_scheme?.steps?.length > 0 && (
                      <details className="mt-3 rounded-lg bg-paper p-3 text-sm">
                        <summary className="cursor-pointer font-semibold">Marking scheme</summary>
                        <ul className="mt-2 space-y-1">
                          {q.marking_scheme.steps.map((s, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="shrink-0 rounded bg-cornflower-light px-1.5 font-semibold">{s.marks}</span>
                              <MathText text={s.text} />
                            </li>
                          ))}
                        </ul>
                        {q.marking_scheme.final_answer && (
                          <p className="mt-2 border-t border-ink/10 pt-2">
                            <span className="font-semibold">Answer: </span>
                            <MathText text={q.marking_scheme.final_answer} />
                          </p>
                        )}
                      </details>
                    )}

                    <p className="mt-2 text-xs text-ink/50">{q.max_marks} mark{q.max_marks > 1 ? 's' : ''}</p>
                  </div>
                  <button
                    onClick={() => removeQuestion(q)}
                    title="Delete question"
                    className="rounded-lg p-2 text-ink/40 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}