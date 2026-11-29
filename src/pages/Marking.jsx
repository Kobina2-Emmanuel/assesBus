import { useEffect, useRef, useState } from 'react'
import { Sparkles, Loader2, Check, CheckCheck, AlertTriangle, Square, ClipboardCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { askAI } from '../lib/ai'
import MathText from '../components/MathText'

const FILTERS = [
  { id: 'todo', label: 'To review' },
  { id: 'done', label: 'Approved' },
  { id: 'all', label: 'All' },
]

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export default function Marking() {
  const [tests, setTests] = useState([])
  const [testId, setTestId] = useState('')
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState('todo')
  const [loading, setLoading] = useState(true)
  const [loadingItems, setLoadingItems] = useState(false)
  const [progress, setProgress] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const stopRef = useRef(false)

  useEffect(() => {
    supabase
      .from('tests')
      .select('id, title, classes(name)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else {
          setTests(data)
          setTestId(data[0]?.id ?? '')
        }
        setLoading(false)
      })
  }, [])

  async function loadItems(id) {
    setLoadingItems(true)
    const { data, error } = await supabase
      .from('answers')
      .select(
        'id, answer_text, ai_score, ai_reasoning, low_confidence, final_score, approved, ' +
          'questions!inner(id, body, kind, max_marks, marking_scheme, position), ' +
          'submissions!inner(test_id, students(name))'
      )
      .eq('submissions.test_id', id)
      .neq('questions.kind', 'objective')

    if (error) {
      setError(error.message)
      setLoadingItems(false)
      return
    }

    const list = data
      .map((a) => ({
        id: a.id,
        student: a.submissions?.students?.name ?? 'Unknown student',
        question: a.questions,
        answer: a.answer_text ?? '',
        aiScore: a.ai_score,
        reasoning: a.ai_reasoning,
        low: !!a.low_confidence,
        approved: !!a.approved,
        draft: a.approved ? a.final_score : a.ai_score ?? '',
      }))
      .sort(
        (x, y) =>
          x.student.localeCompare(y.student) || Number(x.question.position) - Number(y.question.position)
      )
    setItems(list)
    setError('')
    setLoadingItems(false)
  }

  useEffect(() => {
    if (testId) loadItems(testId)
  }, [testId])

  function patchItem(id, patch) {
    setItems((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  }

  async function aiMark(item) {
    let patch
    if (!item.answer.trim()) {
      patch = { ai_score: 0, ai_reasoning: 'No answer was given.', low_confidence: false }
    } else {
      const res = await askAI({
        task: 'mark_answer',
        question: item.question.body,
        scheme: item.question.marking_scheme,
        answer: item.answer,
        marks: Number(item.question.max_marks),
      })
      const score = Math.min(Math.max(Number(res.score) || 0, 0), Number(item.question.max_marks))
      patch = { ai_score: score, ai_reasoning: res.reasoning || '', low_confidence: res.confidence === 'low' }
    }
    const { error } = await supabase.from('answers').update(patch).eq('id', item.id)
    if (error) throw new Error(error.message)
    patchItem(item.id, {
      aiScore: patch.ai_score,
      reasoning: patch.ai_reasoning,
      low: patch.low_confidence,
      draft: patch.ai_score,
    })
  }

  async function markOne(item) {
    setBusyId(item.id)
    setError('')
    try {
      await aiMark(item)
    } catch (err) {
      setError(err.message)
    }
    setBusyId(null)
  }

  async function markAll() {
    const todo = items.filter((x) => !x.approved && x.aiScore == null)
    if (!todo.length) return setError('Nothing left to mark with AI.')
    stopRef.current = false
    setError('')
    let failed = 0
    for (let i = 0; i < todo.length; i++) {
      if (stopRef.current) break
      setProgress({ done: i, total: todo.length })
      try {
        await aiMark(todo[i])
      } catch (err) {
        failed++
        setError(`${failed} answer${failed > 1 ? 's' : ''} could not be marked. Last error: ${err.message}`)
      }
      await wait(700)
    }
    setProgress(null)
  }

  async function approve(item) {
    const max = Number(item.question.max_marks)
    const score = Number(item.draft)
    if (item.draft === '' || item.draft === null || Number.isNaN(score)) return setError('Enter a score first.')
    const final = Math.min(Math.max(score, 0), max)
    setBusyId(item.id)
    const { error } = await supabase.from('answers').update({ final_score: final, approved: true }).eq('id', item.id)
    if (error) setError(error.message)
    else {
      setError('')
      patchItem(item.id, { approved: true, draft: final })
    }
    setBusyId(null)
  }

  async function approveConfident() {
    const ready = items.filter((x) => !x.approved && x.aiScore != null && !x.low)
    if (!ready.length) return setError('No confident AI marks are waiting for approval.')
    if (!window.confirm(`Approve ${ready.length} AI marks that were not flagged as unsure? Review a few first if you have not.`)) return
    setError('')
    for (const item of ready) {
      const { error } = await supabase
        .from('answers')
        .update({ final_score: Number(item.draft), approved: true })
        .eq('id', item.id)
      if (error) return setError(error.message)
      patchItem(item.id, { approved: true })
    }
  }

  const todoCount = items.filter((x) => !x.approved).length
  const unmarkedCount = items.filter((x) => !x.approved && x.aiScore == null).length
  const shown = items.filter((x) => (filter === 'todo' ? !x.approved : filter === 'done' ? x.approved : true))

  return (
    <div className="mx-auto max-w-4xl">
      <div className="animate-fade-up">
        <p className="text-sm font-semibold uppercase tracking-widest text-cornflower-dark">Written answers</p>
        <h1 className="mt-1 text-4xl font-bold text-ink">Marking</h1>
        <p className="mt-2 text-ink/60">
          The AI drafts a mark from your scheme. You check it, adjust if needed, then approve.
        </p>
      </div>

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : tests.length === 0 ? (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center text-ink/60">
          No tests yet.
        </div>
      ) : (
        <>
          <select
            value={testId}
            onChange={(e) => setTestId(e.target.value)}
            className="mt-6 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
          >
            {tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.classes?.name} · {t.title}
              </option>
            ))}
          </select>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {progress ? (
              <button
                onClick={() => (stopRef.current = true)}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 font-semibold text-white"
              >
                <Square size={16} /> Stop ({progress.done}/{progress.total})
              </button>
            ) : (
              <button
                onClick={markAll}
                disabled={!unmarkedCount}
                className="flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-40"
              >
                <Sparkles size={16} /> Mark {unmarkedCount} with AI
              </button>
            )}
            <button
              onClick={approveConfident}
              className="flex items-center gap-2 rounded-xl border border-ink/20 bg-white px-4 py-2.5 font-semibold text-ink transition hover:border-cornflower"
            >
              <CheckCheck size={16} /> Approve confident marks
            </button>
            <span className="ml-auto text-sm text-ink/60">{todoCount} left to approve</span>
          </div>

          {progress && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-dark">
              <div
                className="h-full rounded-full bg-cornflower transition-all"
                style={{ width: `${(progress.done / progress.total) * 100}%` }}
              />
            </div>
          )}

          <div className="mt-4 flex gap-2 rounded-xl bg-paper-dark p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  filter === f.id ? 'bg-ink text-paper shadow' : 'text-ink/60 hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

          {loadingItems ? (
            <div className="mt-10 flex justify-center text-cornflower">
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : shown.length === 0 ? (
            <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cornflower-light text-cornflower-dark">
                <ClipboardCheck size={28} />
              </div>
              <p className="mt-3 text-ink/70">
                {items.length === 0
                  ? 'No written answers yet. They appear here once students submit a test with theory or worked questions.'
                  : 'Nothing in this view.'}
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {shown.map((x) => {
                const max = Number(x.question.max_marks)
                return (
                  <div key={x.id} className="animate-fade-up rounded-2xl border border-ink/10 bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-paper">{x.student}</span>
                      <span className="text-xs font-semibold text-ink/50">Question {x.question.position}</span>
                      {x.low && !x.approved && (
                        <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                          <AlertTriangle size={12} /> AI unsure, check this one
                        </span>
                      )}
                      {x.approved && (
                        <span className="flex items-center gap-1 rounded-full bg-cornflower-light px-2.5 py-1 text-xs font-semibold text-ink">
                          <Check size={12} /> Approved
                        </span>
                      )}
                    </div>

                    <div className="mt-3 text-ink">
                      <MathText text={x.question.body} />
                    </div>

                    <div className="mt-3 rounded-xl bg-paper p-3">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-ink/40">Student answer</p>
                      {x.answer.trim() ? (
                        <p className="whitespace-pre-wrap text-ink">{x.answer}</p>
                      ) : (
                        <p className="italic text-ink/50">No answer given.</p>
                      )}
                    </div>

                    {x.question.marking_scheme?.steps?.length > 0 && (
                      <details className="mt-3 rounded-xl bg-paper p-3 text-sm">
                        <summary className="cursor-pointer font-semibold text-ink">Marking scheme</summary>
                        <ul className="mt-2 space-y-1 text-ink">
                          {x.question.marking_scheme.steps.map((s, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="shrink-0 rounded bg-cornflower-light px-1.5 font-semibold">{s.marks}</span>
                              <MathText text={s.text} />
                            </li>
                          ))}
                        </ul>
                        {x.question.marking_scheme.final_answer && (
                          <p className="mt-2 border-t border-ink/10 pt-2 text-ink">
                            <span className="font-semibold">Answer: </span>
                            <MathText text={x.question.marking_scheme.final_answer} />
                          </p>
                        )}
                      </details>
                    )}

                    {x.reasoning && (
                      <p className="mt-3 rounded-xl bg-cornflower-light/50 p-3 text-sm text-ink/80">
                        <span className="font-semibold">AI reasoning: </span>
                        {x.reasoning}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label className="text-sm text-ink/70">Score</label>
                      <input
                        type="number"
                        min="0"
                        max={max}
                        step="0.5"
                        value={x.draft ?? ''}
                        onChange={(e) => patchItem(x.id, { draft: e.target.value, approved: false })}
                        className="w-20 rounded-xl border border-ink/15 px-3 py-2 text-center outline-none focus:border-cornflower"
                      />
                      <span className="text-sm text-ink/60">/ {max}</span>

                      <div className="ml-auto flex gap-2">
                        {!x.approved && (
                          <button
                            onClick={() => markOne(x)}
                            disabled={busyId === x.id || !!progress}
                            className="flex items-center gap-2 rounded-xl border border-ink/20 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:border-cornflower disabled:opacity-40"
                          >
                            {busyId === x.id ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                            {x.aiScore == null ? 'AI mark' : 'Re-mark'}
                          </button>
                        )}
                        <button
                          onClick={() => approve(x)}
                          disabled={busyId === x.id}
                          className="flex items-center gap-2 rounded-xl bg-cornflower px-4 py-2 text-sm font-semibold text-ink transition hover:bg-cornflower-dark disabled:opacity-40"
                        >
                          <Check size={14} /> {x.approved ? 'Saved' : 'Approve'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}