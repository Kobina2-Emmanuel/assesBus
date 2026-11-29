import { useState } from 'react'
import { Sparkles, Loader2, Plus, Trash2, Check, X, Wand2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { askAI } from '../lib/ai'
import MathText from './MathText'

const KINDS = [
  { id: 'theory', label: 'Theory' },
  { id: 'worked', label: 'Worked example' },
]

function cleanSteps(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .map((s) => ({ text: String(s?.text ?? '').trim(), marks: Number(s?.marks) || 0 }))
    .filter((s) => s.text)
}

const total = (steps) => steps.reduce((t, s) => t + (Number(s.marks) || 0), 0)

function toRow(q, testId, position) {
  return {
    test_id: testId,
    position,
    kind: q.kind,
    body: q.body,
    correct_answer: q.finalAnswer || null,
    marking_scheme: { steps: q.steps, final_answer: q.finalAnswer || '' },
    max_marks: q.marks,
  }
}

function Scheme({ steps, finalAnswer }) {
  return (
    <div className="mt-2 rounded-lg bg-paper p-3 text-sm text-ink">
      <ul className="space-y-1">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className="shrink-0 rounded bg-cornflower-light px-1.5 font-semibold">{s.marks}</span>
            <MathText text={s.text} />
          </li>
        ))}
      </ul>
      {finalAnswer && (
        <p className="mt-2 border-t border-ink/10 pt-2">
          <span className="font-semibold">Answer: </span>
          <MathText text={finalAnswer} />
        </p>
      )}
    </div>
  )
}

const inputCls =
  'w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20'

export default function TheoryBuilder({ testId, nextPosition, onAdded }) {
  const [kind, setKind] = useState('theory')
  const [body, setBody] = useState('')
  const [marks, setMarks] = useState(5)
  const [steps, setSteps] = useState([])
  const [finalAnswer, setFinalAnswer] = useState('')
  const [drafting, setDrafting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState('')
  const [count, setCount] = useState(3)
  const [genBusy, setGenBusy] = useState(false)
  const [drafts, setDrafts] = useState([])

  const allocated = total(steps)
  const matches = allocated === (Number(marks) || 0)

  async function draftScheme() {
    if (!body.trim()) return setError('Write the question first.')
    setDrafting(true)
    setError('')
    try {
      const res = await askAI({ task: 'draft_scheme', body, kind, marks: Number(marks) || 5 })
      const s = cleanSteps(res.steps)
      if (!s.length) throw new Error('The AI did not return a usable scheme. Try again.')
      setSteps(s)
      setFinalAnswer(String(res.final_answer ?? ''))
    } catch (err) {
      setError(err.message)
    }
    setDrafting(false)
  }

  function updateStep(i, patch) {
    setSteps((list) => list.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    if (!body.trim()) return setError('Write the question first.')
    if (!steps.length || steps.some((s) => !s.text.trim())) return setError('Add a marking scheme with filled-in steps.')
    if (!matches) return setError(`The steps add up to ${allocated} marks but the question is worth ${marks}.`)

    setSaving(true)
    const row = toRow({ kind, body: body.trim(), marks: Number(marks), steps, finalAnswer }, testId, nextPosition)
    const { error } = await supabase.from('questions').insert(row)
    if (error) setError(error.message)
    else {
      setBody('')
      setSteps([])
      setFinalAnswer('')
      await onAdded()
    }
    setSaving(false)
  }

  async function generate(e) {
    e.preventDefault()
    if (!topic.trim()) return setError('Enter a topic first.')
    setGenBusy(true)
    setError('')
    try {
      const res = await askAI({ task: 'generate_theory', topic, level, count, kind, marks: Number(marks) || 5 })
      const good = (res.questions ?? [])
        .map((q) => {
          const s = cleanSteps(q.steps)
          const m = total(s)
          if (!q || typeof q.body !== 'string' || !s.length || m < 1) return null
          return { kind, body: q.body.trim(), marks: m, steps: s, finalAnswer: String(q.final_answer ?? '') }
        })
        .filter(Boolean)
      if (!good.length) setError('The AI did not return usable questions. Try again.')
      setDrafts(good)
    } catch (err) {
      setError(err.message)
    }
    setGenBusy(false)
  }

  async function addDrafts(list) {
    if (!list.length) return
    setError('')
    const rows = list.map((q, i) => toRow(q, testId, nextPosition + i))
    const { error } = await supabase.from('questions').insert(rows)
    if (error) return setError(error.message)
    setDrafts((d) => d.filter((x) => !list.includes(x)))
    await onAdded()
  }

  return (
    <div className="space-y-6">
      {/* Kind switch */}
      <div className="flex gap-2 rounded-xl bg-paper-dark p-1">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => setKind(k.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              kind === k.id ? 'bg-ink text-paper shadow' : 'text-ink/60 hover:text-ink'
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {/* Generate with AI */}
      <div className="animate-fade-up rounded-2xl border border-cornflower/40 bg-cornflower-light/40 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Sparkles size={18} className="text-cornflower-dark" /> Generate with AI
        </h2>
        <p className="mt-1 text-sm text-ink/60">
          Each question comes with a draft marking scheme. Review both before adding.
        </p>
        <form onSubmit={generate} className="mt-3 space-y-2">
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic, e.g. Vectors" className={inputCls} />
          <div className="flex gap-2">
            <input value={level} onChange={(e) => setLevel(e.target.value)} placeholder="Level, e.g. SHS 2" className={`${inputCls} min-w-0 flex-1`} />
            <input type="number" min="1" max="8" value={count} onChange={(e) => setCount(e.target.value)} title="How many questions" className="w-20 rounded-xl border border-ink/15 bg-white px-3 py-2.5 outline-none focus:border-cornflower" />
            <input type="number" min="1" max="30" value={marks} onChange={(e) => setMarks(e.target.value)} title="Marks per question" className="w-20 rounded-xl border border-ink/15 bg-white px-3 py-2.5 outline-none focus:border-cornflower" />
          </div>
          <p className="text-xs text-ink/50">Number of questions, then marks per question.</p>
          <button
            disabled={genBusy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
          >
            {genBusy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {genBusy ? 'Thinking...' : 'Generate questions'}
          </button>
        </form>

        {drafts.length > 0 && (
          <div className="mt-4 space-y-3">
            <button
              onClick={() => addDrafts(drafts)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cornflower px-4 py-2.5 font-semibold text-ink transition hover:bg-cornflower-dark"
            >
              <Check size={18} /> Add all {drafts.length}
            </button>
            {drafts.map((q, i) => (
              <div key={i} className="rounded-xl bg-white p-3 text-ink">
                <MathText text={q.body} />
                <p className="mt-1 text-xs text-ink/50">{q.marks} marks</p>
                <Scheme steps={q.steps} finalAnswer={q.finalAnswer} />
                <div className="mt-2 flex gap-2">
                  <button onClick={() => addDrafts([q])} className="flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-paper">
                    <Check size={14} /> Add
                  </button>
                  <button onClick={() => setDrafts((d) => d.filter((x) => x !== q))} className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-ink/60 hover:bg-paper-dark">
                    <X size={14} /> Discard
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Write your own */}
      <form onSubmit={save} className="animate-fade-up space-y-3 rounded-2xl border border-ink/10 bg-white p-5">
        <h2 className="text-lg font-semibold text-ink">
          Write your own {kind === 'worked' ? 'worked example' : 'theory question'}
        </h2>

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          placeholder="Type or paste your question. Use $...$ for maths."
          className="w-full rounded-xl border border-ink/15 px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
        />

        {body.trim() && (
          <div className="rounded-xl bg-paper p-3 text-ink">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-ink/40">Preview</p>
            <MathText text={body} />
          </div>
        )}

        <div className="flex items-center gap-3">
          <label htmlFor="theory-marks" className="text-sm text-ink/70">Total marks</label>
          <input
            id="theory-marks"
            type="number"
            min="1"
            max="30"
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            className="w-20 rounded-xl border border-ink/15 px-3 py-2 outline-none focus:border-cornflower"
          />
          <button
            type="button"
            onClick={draftScheme}
            disabled={drafting}
            className="ml-auto flex items-center gap-2 rounded-xl bg-cornflower px-4 py-2.5 font-semibold text-ink transition hover:-translate-y-0.5 hover:bg-cornflower-dark disabled:opacity-70"
          >
            {drafting ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />}
            Draft scheme with AI
          </button>
        </div>

        {/* Marking scheme editor */}
        <div className="space-y-2 rounded-xl bg-paper p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Marking scheme</p>
            <p className={`text-xs font-semibold ${matches ? 'text-cornflower-dark' : 'text-red-600'}`}>
              {allocated} / {Number(marks) || 0} marks
            </p>
          </div>

          {steps.length === 0 && (
            <p className="text-sm text-ink/50">No steps yet. Draft with AI, or add your own steps.</p>
          )}

          {steps.map((s, i) => (
            <div key={i} className="flex items-start gap-2">
              <textarea
                value={s.text}
                onChange={(e) => updateStep(i, { text: e.target.value })}
                rows={2}
                placeholder="What the student must show"
                className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-cornflower"
              />
              <input
                type="number"
                min="0"
                value={s.marks}
                onChange={(e) => updateStep(i, { marks: e.target.value })}
                title="Marks for this step"
                className="w-16 rounded-xl border border-ink/15 bg-white px-2 py-2 text-center outline-none focus:border-cornflower"
              />
              <button
                type="button"
                onClick={() => setSteps((list) => list.filter((_, idx) => idx !== i))}
                title="Remove step"
                className="rounded-lg p-2 text-ink/40 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setSteps((list) => [...list, { text: '', marks: 1 }])}
            className="flex items-center gap-1 text-sm font-semibold text-cornflower-dark hover:underline"
          >
            <Plus size={14} /> Add step
          </button>

          <input
            value={finalAnswer}
            onChange={(e) => setFinalAnswer(e.target.value)}
            placeholder="Final answer / model answer"
            className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-cornflower"
          />
        </div>

        <button
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          Add question
        </button>
      </form>
    </div>
  )
}