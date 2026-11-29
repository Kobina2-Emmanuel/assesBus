import { useState } from 'react'
import { Sparkles, Loader2, Check, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { askAI } from '../lib/ai'
import MathText from './MathText'

const letters = ['A', 'B', 'C', 'D']

function clean(q) {
  if (!q || typeof q.body !== 'string' || !Array.isArray(q.options) || q.options.length !== 4) return null
  const correct = Number(q.correct)
  if (!Number.isInteger(correct) || correct < 0 || correct > 3) return null
  return {
    body: q.body.trim(),
    options: q.options.map((o) => String(o).trim()),
    correct,
    marks: Number(q.marks) || 1,
  }
}

export default function AIGenerator({ testId, nextPosition, onAdded }) {
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState('')
  const [count, setCount] = useState(5)
  const [drafts, setDrafts] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function generate(e) {
    e.preventDefault()
    if (!topic.trim()) return setError('Enter a topic first.')
    setBusy(true)
    setError('')
    try {
      const res = await askAI({ task: 'generate_questions', topic, level, count })
      const good = (res.questions ?? []).map(clean).filter(Boolean)
      if (!good.length) setError('The AI did not return usable questions. Try again.')
      setDrafts(good)
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  async function save(list) {
    if (!list.length) return
    setError('')
    const rows = list.map((q, i) => ({
      test_id: testId,
      position: nextPosition + i,
      kind: 'objective',
      body: q.body,
      options: q.options,
      correct_answer: String(q.correct),
      max_marks: q.marks,
    }))
    const { error } = await supabase.from('questions').insert(rows)
    if (error) return setError(error.message)
    setDrafts((d) => d.filter((x) => !list.includes(x)))
    await onAdded()
  }

  return (
    <div className="animate-fade-up rounded-2xl border border-cornflower/40 bg-cornflower-light/40 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
        <Sparkles size={18} className="text-cornflower-dark" /> Generate with AI
      </h2>
      <p className="mt-1 text-sm text-ink/60">
        The AI drafts questions. Check each one before adding it, because it can make mistakes.
      </p>

      <form onSubmit={generate} className="mt-3 space-y-2">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic, e.g. Quadratic equations"
          className="w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
        />
        <div className="flex gap-2">
          <input
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            placeholder="Level, e.g. SHS 2"
            className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
          />
          <input
            type="number" min="1" max="15" value={count}
            onChange={(e) => setCount(e.target.value)}
            title="How many questions"
            className="w-20 rounded-xl border border-ink/15 bg-white px-3 py-2.5 outline-none focus:border-cornflower"
          />
        </div>
        <button
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {busy ? 'Thinking...' : 'Generate questions'}
        </button>
      </form>

      {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {drafts.length > 0 && (
        <div className="mt-4 space-y-3">
          <button
            onClick={() => save(drafts)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cornflower px-4 py-2.5 font-semibold text-ink transition hover:bg-cornflower-dark"
          >
            <Check size={18} /> Add all {drafts.length}
          </button>
          {drafts.map((q, i) => (
            <div key={i} className="rounded-xl bg-white p-3 text-ink">
              <MathText text={q.body} />
              <ul className="mt-2 space-y-1">
                {q.options.map((o, idx) => (
                  <li
                    key={idx}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1 text-sm ${
                      idx === q.correct ? 'bg-cornflower-light font-medium' : 'bg-paper'
                    }`}
                  >
                    <span className="font-semibold">{letters[idx]}.</span>
                    <MathText text={o} />
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => save([q])}
                  className="flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-paper"
                >
                  <Check size={14} /> Add
                </button>
                <button
                  onClick={() => setDrafts((d) => d.filter((x) => x !== q))}
                  className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-ink/60 hover:bg-paper-dark"
                >
                  <X size={14} /> Discard
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}