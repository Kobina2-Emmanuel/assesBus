import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Send, Loader2, PartyPopper } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import MathText from '../components/MathText'
import { getStudent, studentRpc } from '../lib/student'

const letters = ['A', 'B', 'C', 'D']
const has = (v) => v !== undefined && String(v).trim() !== ''

export default function StudentTest() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [test, setTest] = useState(null)
  const [answers, setAnswers] = useState({})
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!getStudent()) {
      navigate('/student', { replace: true })
      return
    }
    studentRpc('student_get_test', { p_test: id })
      .then(setTest)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id, navigate])

  if (loading) {
    return (
      <StudentShell>
        <div className="mt-20 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      </StudentShell>
    )
  }

  if (!test) {
    return (
      <StudentShell>
        <div className="rounded-2xl bg-white p-6 text-center">
          <p className="text-ink">{error || 'Test not found.'}</p>
          <Link to="/student/tests" className="mt-4 inline-block font-semibold text-cornflower-dark hover:underline">
            Back to my tests
          </Link>
        </div>
      </StudentShell>
    )
  }

  if (result) {
    return (
      <StudentShell>
        <div className="animate-fade-up rounded-3xl border border-ink/10 bg-white p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cornflower text-ink">
            <PartyPopper size={32} />
          </div>
          <h1 className="mt-4 text-3xl font-bold text-ink">Submitted!</h1>
          {Number(result.objective_total) > 0 && (
            <>
              <p className="mt-4 text-sm uppercase tracking-widest text-ink/50">Objective score</p>
              <p className="text-6xl font-bold text-ink">
                {result.score}
                <span className="text-3xl text-ink/40"> / {result.objective_total}</span>
              </p>
            </>
          )}
          {result.pending > 0 && (
            <p className="mt-4 text-ink/70">
              {result.pending} written question{result.pending > 1 ? 's' : ''} will be marked by your teacher.
            </p>
          )}
          <Link
            to="/student/tests"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:bg-ink-soft"
          >
            Back to my tests
          </Link>
        </div>
      </StudentShell>
    )
  }

  const questions = test.questions
  const q = questions[index]
  const answered = questions.filter((x) => has(answers[x.id])).length
  const last = index === questions.length - 1

  function setAnswer(value) {
    setAnswers((a) => ({ ...a, [q.id]: value }))
  }

  async function submit() {
    const missing = questions.length - answered
    if (missing > 0 && !window.confirm(`You have ${missing} unanswered question${missing > 1 ? 's' : ''}. Submit anyway?`)) return
    setBusy(true)
    setError('')
    try {
      setResult(await studentRpc('student_submit', { p_test: id, p_answers: answers }))
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  return (
    <StudentShell>
      <div className="animate-fade-up">
        <h1 className="text-2xl font-bold text-ink">{test.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-dark">
            <div
              className="h-full rounded-full bg-cornflower transition-all duration-500"
              style={{ width: `${(answered / questions.length) * 100}%` }}
            />
          </div>
          <span className="text-sm text-ink/60">{answered}/{questions.length} answered</span>
        </div>
      </div>

      {/* Question jump buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        {questions.map((x, i) => (
          <button
            key={x.id}
            onClick={() => setIndex(i)}
            className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${
              i === index
                ? 'bg-ink text-paper'
                : has(answers[x.id])
                ? 'bg-cornflower text-ink'
                : 'bg-white text-ink/60 ring-1 ring-ink/10 hover:bg-cornflower-light'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div key={q.id} className="animate-fade-up mt-4 rounded-2xl border border-ink/10 bg-white p-5">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink/40">
          <span>Question {index + 1} of {questions.length}</span>
          <span>{q.max_marks} mark{q.max_marks > 1 ? 's' : ''}</span>
        </div>

        <div className="mt-3 text-lg text-ink">
          <MathText text={q.body} />
        </div>

        {q.kind === 'objective' ? (
          <div className="mt-4 space-y-2">
            {(q.options ?? []).map((o, i) => {
              const picked = answers[q.id] === String(i)
              return (
                <button
                  key={i}
                  onClick={() => setAnswer(String(i))}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                    picked
                      ? 'border-cornflower bg-cornflower-light shadow-md shadow-cornflower/20'
                      : 'border-ink/10 bg-paper hover:border-cornflower/60'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bold ${
                      picked ? 'bg-cornflower text-ink' : 'bg-white text-ink/60'
                    }`}
                  >
                    {letters[i]}
                  </span>
                  <span className="text-ink"><MathText text={o} /></span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-4">
            <textarea
              value={answers[q.id] ?? ''}
              onChange={(e) => setAnswer(e.target.value)}
              rows={8}
              placeholder="Type your answer here. Write one step per line."
              className="w-full rounded-xl border border-ink/15 p-4 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
            />
          </div>
        )}
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <div className="mt-4 flex gap-3">
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="flex items-center gap-2 rounded-xl border border-ink/20 bg-white px-5 py-3 font-semibold text-ink transition hover:border-cornflower disabled:opacity-40"
        >
          <ArrowLeft size={18} /> Back
        </button>

        {last ? (
          <button
            onClick={submit}
            disabled={busy}
            className="ml-auto flex items-center gap-2 rounded-xl bg-cornflower px-6 py-3 font-semibold text-ink shadow-lg shadow-cornflower/30 transition hover:-translate-y-0.5 hover:bg-cornflower-dark disabled:opacity-70"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            Submit test
          </button>
        ) : (
          <button
            onClick={() => setIndex((i) => i + 1)}
            className="ml-auto flex items-center gap-2 rounded-xl bg-ink px-6 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft"
          >
            Next <ArrowRight size={18} />
          </button>
        )}
      </div>
    </StudentShell>
  )
}