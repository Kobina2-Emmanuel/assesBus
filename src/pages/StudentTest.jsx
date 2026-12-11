import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  X, ArrowLeft, ArrowRight, Send, Loader2, Check, PartyPopper,
  Timer, ShieldAlert, AlertTriangle, Play, ListChecks,
} from 'lucide-react'
import StudentShell from '../components/StudentShell'
import ProgressRing from '../components/ProgressRing'
import PhotoAnswer from '../components/PhotoAnswer'
import MathText from '../components/MathText'
import useCountUp from '../lib/useCountUp'
import { getStudent, studentRpc } from '../lib/student'

const letters = ['A', 'B', 'C', 'D']
const has = (v) => v !== undefined && String(v).trim() !== ''
const colours = ['bg-cornflower', 'bg-white', 'bg-cornflower-light', 'bg-cornflower-dark']
const block = (e) => e.preventDefault()

function formatTime(total) {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 8) * 0.15,
        duration: 2.4 + (i % 5) * 0.35,
        size: 6 + (i % 4) * 3,
        colour: colours[i % colours.length],
        round: i % 3 === 0,
      })),
    []
  )
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-screen overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`animate-confetti absolute top-0 ${p.colour} ${p.round ? 'rounded-full' : 'rounded-sm'}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.4,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

export default function StudentTest() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [test, setTest] = useState(null)
  const [running, setRunning] = useState(false)
  const [answers, setAnswers] = useState({})
  const [photos, setPhotos] = useState({})
  const [uploading, setUploading] = useState(false)
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState('fwd')
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [remaining, setRemaining] = useState(null)
  const [switches, setSwitches] = useState(0)
  const [warn, setWarn] = useState(false)

  const endAtRef = useRef(null)
  const autoRef = useRef(false)
  const submitRef = useRef(null)
  const leftRef = useRef(false)
  const pickingRef = useRef(0)

  const shownScore = useCountUp(result ? Number(result.score) : 0, 1100)
  const backupKey = () => `exam-${getStudent()?.id}-${id}`

  function startRun(data) {
    endAtRef.current = data.seconds_left == null ? null : Date.now() + data.seconds_left * 1000
    setRemaining(data.seconds_left ?? null)
    setSwitches(data.tab_switches ?? 0)
    try {
      const saved = JSON.parse(localStorage.getItem(backupKey()))
      if (saved) {
        setAnswers(saved.answers ?? {})
        setPhotos(
          Object.fromEntries(
            Object.entries(saved.photos ?? {}).map(([k, list]) => [k, list.map((path) => ({ path, preview: null }))])
          )
        )
        setIndex(Math.min(saved.index ?? 0, Math.max(0, (data.questions?.length ?? 1) - 1)))
      }
    } catch {}
    setRunning(true)
  }

  // Load the test overview. If the test was already started, resume it.
  useEffect(() => {
    if (!getStudent()) {
      navigate('/student', { replace: true })
      return
    }
    studentRpc('student_start_test', { p_test: id, p_begin: false })
      .then((data) => {
        setTest(data)
        if (data.started) startRun(data)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate])

  // Countdown, based on the server's deadline
  useEffect(() => {
    if (!running || result || endAtRef.current == null) return
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0 && !autoRef.current) {
        autoRef.current = true
        submitRef.current?.(true)
      }
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [running, result])

  // Count and warn when the student leaves the test page
  useEffect(() => {
    if (!running || result) return
    const onChange = async () => {
      if (!document.hidden) {
        if (leftRef.current) {
          leftRef.current = false
          setWarn(true)
        }
        return
      }
      if (Date.now() < pickingRef.current) return // choosing a photo is allowed
      leftRef.current = true
      try {
        setSwitches(await studentRpc('student_report_switch', { p_test: id }))
      } catch {
        /* ignore */
      }
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [running, result, id])

  // Keep a copy of the answers on this device in case the page reloads
  useEffect(() => {
    if (!running || result) return
    try {
      localStorage.setItem(
        backupKey(),
        JSON.stringify({
          answers,
          index,
          photos: Object.fromEntries(Object.entries(photos).map(([k, list]) => [k, list.map((p) => p.path)])),
        })
      )
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, photos, index, running, result])

  async function begin() {
    setStarting(true)
    setError('')
    try {
          const data = await studentRpc('student_start_test', { p_test: id, p_begin: true })
      setTest(data)
      try { localStorage.removeItem(backupKey()) } catch {}
      startRun(data)
    } catch (err) {
      setError(err.message)
    }
    setStarting(false)
  }

  async function submit(auto = false) {
    if (busy) return
    const questions = test?.questions ?? []
    const isDone = (x) => has(answers[x.id]) || (photos[x.id]?.length ?? 0) > 0
    const missing = questions.filter((x) => !isDone(x)).length
    if (!auto && missing > 0 && !window.confirm(`You have ${missing} unanswered question${missing > 1 ? 's' : ''}. Submit anyway?`)) return

    setBusy(true)
    setError('')
    const photoPaths = {}
    for (const [qid, list] of Object.entries(photos)) {
      if (list.length) photoPaths[qid] = list.map((p) => p.path)
    }
    try {
      const res = await studentRpc('student_submit', {
        p_test: id,
        p_answers: answers,
        p_photos: photoPaths,
        p_auto: auto,
      })
      try { localStorage.removeItem(backupKey()) } catch {}
      setResult(res)
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }
  submitRef.current = submit

  if (loading) {
    return (
      <StudentShell hideNav>
        <div className="mt-20 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      </StudentShell>
    )
  }

  if (!test) {
    return (
      <StudentShell>
        <div className="rounded-3xl bg-ink-soft p-6 text-center">
          <p>{error || 'Test not found.'}</p>
          <Link to="/student/tests" className="mt-4 inline-block font-medium text-cornflower hover:underline">
            Back to my tests
          </Link>
        </div>
      </StudentShell>
    )
  }

  if (result) {
    const total = Number(result.objective_total)
    const pct = total > 0 ? Math.round((Number(result.score) / total) * 100) : 0
    const message = pct >= 70 ? 'Great work!' : pct >= 50 ? 'Good effort!' : 'Keep practising, you will get there.'
    return (
      <StudentShell>
        <Confetti />
        <div className="animate-pop relative rounded-3xl bg-ink-soft p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cornflower text-ink">
            <PartyPopper size={26} />
          </div>
          <h1 className="mt-4 text-3xl font-semibold">Submitted</h1>

          {total > 0 && (
            <>
              <div className="mt-6 flex justify-center">
                <ProgressRing percent={pct} size={150} stroke={12}>
                  <span className="text-4xl">{Math.round(shownScore)}</span>
                </ProgressRing>
              </div>
              <p className="mt-3 text-sm text-mute">Objective score, out of {total}</p>
              <p className="mt-2 text-lg font-medium">{message}</p>
            </>
          )}

          {result.pending > 0 && (
            <p className="mt-4 rounded-2xl bg-ink-raised p-3 text-sm text-mute">
              {result.pending} written question{result.pending > 1 ? 's' : ''} will be marked by your teacher.
            </p>
          )}

          <Link
            to="/student/tests"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-cornflower px-6 py-3 font-semibold text-ink transition active:scale-[0.98]"
          >
            Back to home
          </Link>
        </div>
      </StudentShell>
    )
  }

  // Start screen: the clock has not started yet
  if (!running) {
    const rules = [
      test.duration_minutes
        ? `You have ${test.duration_minutes} minutes. The clock starts when you press Start and cannot be paused.`
        : 'There is no time limit on this test.',
      'Stay on this page. Leaving it is recorded and your teacher can see how many times it happened.',
      'Copying and pasting is turned off.',
      'You can only take this test once. It submits by itself when the time runs out.',
    ]
    return (
      <StudentShell>
        <div className="animate-fade-up rounded-3xl bg-ink-soft p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cornflower text-ink">
            <ListChecks size={24} />
          </div>
          <h1 className="mt-4 text-3xl font-semibold leading-tight">{test.title}</h1>

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full bg-ink-raised px-3 py-1">{test.question_count} questions</span>
            <span className="rounded-full bg-ink-raised px-3 py-1">{test.total_marks} marks</span>
            {test.duration_minutes && (
              <span className="flex items-center gap-1 rounded-full bg-cornflower px-3 py-1 text-ink">
                <Timer size={12} /> {test.duration_minutes} minutes
              </span>
            )}
          </div>

          <div className="mt-5 rounded-2xl bg-ink-raised p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ShieldAlert size={16} className="text-cornflower" /> Before you start
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-mute">
              {rules.map((r) => (
                <li key={r} className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-cornflower" />
                  {r}
                </li>
              ))}
            </ul>
          </div>

          {error && <p className="mt-4 rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">{error}</p>}

          <button
            onClick={begin}
            disabled={starting}
            className="animate-pulse-soft mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-cornflower text-lg font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
          >
            {starting ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} />}
            Start test
          </button>
          <Link to="/student/tests" className="mt-3 block text-center text-sm text-mute hover:text-white">
            Not now
          </Link>
        </div>
      </StudentShell>
    )
  }

  const student = getStudent()
  const questions = test.questions ?? []
  const q = questions[index]
  const isDone = (x) => has(answers[x.id]) || (photos[x.id]?.length ?? 0) > 0
  const answered = questions.filter(isDone).length
  const last = index === questions.length - 1

  function goTo(i) {
    setDir(i > index ? 'fwd' : 'back')
    setIndex(i)
  }

  function setAnswer(value) {
    setAnswers((a) => ({ ...a, [q.id]: value }))
  }

  function exit() {
    if (!window.confirm('Leave this test? The clock keeps running while you are away.')) return
    navigate('/student/tests')
  }

  const timerClass =
    remaining == null
      ? ''
      : remaining <= 60
      ? 'animate-pulse-soft bg-red-500/20 text-red-300'
      : remaining <= 300
      ? 'bg-amber-400/15 text-amber-300'
      : 'bg-ink-soft text-white'

  return (
    <StudentShell hideNav>
      {/* Warning when the student left the page */}
      {warn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="animate-pop w-full max-w-sm rounded-3xl bg-ink-raised p-6 text-center ring-1 ring-white/10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/15 text-amber-300">
              <AlertTriangle size={26} />
            </div>
            <h2 className="mt-4 text-2xl font-semibold">Warning</h2>
            <p className="mt-2 text-sm text-mute">
              You left the test page. This has been recorded and your teacher will see it. You have left{' '}
              <span className="font-semibold text-white">{Math.max(switches, 1)}</span> time{Math.max(switches, 1) > 1 ? 's' : ''}. Please stay on this page until you finish.
            </p>
            <button
              onClick={() => setWarn(false)}
              className="mt-5 w-full rounded-full bg-white px-5 py-3 font-semibold text-ink transition active:scale-[0.98]"
            >
              I understand
            </button>
          </div>
        </div>
      )}

      {/* Top bar */}
      <div className="animate-fade-up flex items-center gap-3">
        <button
          onClick={exit}
          aria-label="Leave test"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-soft transition active:scale-95 hover:bg-ink-raised"
        >
          <X size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{test.title}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-cornflower transition-all duration-500"
              style={{ width: `${(answered / questions.length) * 100}%` }}
            />
          </div>
        </div>
        {remaining != null && (
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold tabular-nums transition-colors ${timerClass}`}>
            <Timer size={14} /> {formatTime(remaining)}
          </span>
        )}
      </div>

      {switches > 0 && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-300">
          <AlertTriangle size={14} /> You have left this page {switches} time{switches > 1 ? 's' : ''}. This is recorded.
        </p>
      )}

      {/* Question chips */}
      <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
        {questions.map((x, i) => (
          <button
            key={x.id}
            onClick={() => goTo(i)}
            className={`h-10 w-10 shrink-0 rounded-full text-sm font-semibold transition-all active:scale-90 ${
              i === index
                ? 'bg-white text-ink'
                : isDone(x)
                ? 'bg-cornflower text-ink'
                : 'bg-ink-soft text-mute'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* Question */}
      <div
        key={q.id}
        onCopy={block}
        onCut={block}
        onPaste={block}
        onDrop={block}
        onContextMenu={block}
        className={`${dir === 'back' ? 'animate-slide-right' : 'animate-slide-left'} mt-4 rounded-3xl bg-ink-soft p-5`}
      >
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="rounded-full bg-ink-raised px-3 py-1 text-mute">
            {q.kind === 'objective' ? 'Objective' : q.kind === 'worked' ? 'Worked example' : 'Theory'}
          </span>
          <span className="rounded-full bg-cornflower/15 px-3 py-1 text-cornflower">
            {q.max_marks} mark{q.max_marks > 1 ? 's' : ''}
          </span>
        </div>

        <div className="mt-4 select-none text-lg leading-relaxed text-white">
          <MathText text={q.body} />
        </div>

        {q.kind === 'objective' ? (
          <div className="mt-5 space-y-2.5">
            {(q.options ?? []).map((o, pos) => {
              const picked = answers[q.id] === String(o.i)
              return (
                <button
                  key={o.i}
                  onClick={() => setAnswer(String(o.i))}
                  className={`flex w-full select-none items-center gap-3 rounded-2xl p-3.5 text-left transition-all duration-200 active:scale-[0.98] ${
                    picked ? 'bg-cornflower text-ink' : 'bg-ink-raised text-white hover:ring-1 hover:ring-cornflower/50'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${
                      picked ? 'bg-ink text-cornflower' : 'bg-white/10 text-mute'
                    }`}
                  >
                    {picked ? <Check size={18} className="animate-pop" /> : letters[pos]}
                  </span>
                  <span>
                    <MathText text={o.text} />
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-5">
            <textarea
              value={answers[q.id] ?? ''}
              onChange={(e) => setAnswer(e.target.value)}
              rows={6}
              placeholder="Type your answer here, or add photos of your working below."
              className="w-full rounded-2xl bg-ink-raised p-4 text-white outline-none ring-1 ring-white/10 transition placeholder:text-mute focus:ring-2 focus:ring-cornflower [color-scheme:dark]"
            />
            <PhotoAnswer
              studentId={student.id}
              testId={id}
              questionId={q.id}
              photos={photos[q.id] ?? []}
              onChange={(list) => setPhotos((p) => ({ ...p, [q.id]: list }))}
              onBusy={setUploading}
              onPicking={(on) => (pickingRef.current = on ? Date.now() + 180000 : 0)}
            />
          </div>
        )}
      </div>

      {error && <p className="mt-4 rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">{error}</p>}

      {/* Fixed action bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink/90 px-5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg gap-3 py-3">
          <button
            onClick={() => goTo(Math.max(0, index - 1))}
            disabled={index === 0}
            aria-label="Previous question"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink-soft transition active:scale-95 disabled:opacity-30"
          >
            <ArrowLeft size={20} />
          </button>

          {last ? (
            <button
              onClick={() => submit(false)}
              disabled={busy || uploading}
              className="animate-pulse-soft flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-cornflower font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy || uploading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              {uploading ? 'Uploading photo...' : remaining === 0 ? 'Submitting...' : 'Submit test'}
            </button>
          ) : (
            <button
              onClick={() => goTo(index + 1)}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-semibold text-ink transition active:scale-[0.98]"
            >
              Next <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </StudentShell>
  )
}