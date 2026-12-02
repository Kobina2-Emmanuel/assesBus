import { Link } from 'react-router-dom'
import { ArrowRight, Loader2, Timer } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import Logo from '../components/Logo'
import useCountUp from '../lib/useCountUp'
import useStudentTests from '../lib/useStudentTests'
import { getStudent } from '../lib/student'
import { APP_NAME } from '../lib/brand'

const titleCase = (s = '') => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function RiseText({ text, delay = 0.15, step = 0.045 }) {
  return (
    <span aria-label={text}>
      {text.split('').map((ch, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-1 align-bottom">
          <span className="rise inline-block" style={{ animationDelay: `${delay + i * step}s` }}>
            {ch}
          </span>
        </span>
      ))}
    </span>
  )
}

function Stat({ label, value, delay }) {
  const shown = useCountUp(value, 900)
  return (
    <div className="animate-fade-up flex-1 rounded-2xl bg-ink-soft p-4" style={{ animationDelay: `${delay}ms` }}>
      <p className="text-4xl font-semibold tabular-nums">{Math.round(shown)}</p>
      <p className="mt-0.5 text-xs text-mute">{label}</p>
    </div>
  )
}

export default function StudentHome() {
  const { tests, loading, error } = useStudentTests()
  const student = getStudent()
  const first = titleCase((student?.name ?? '').split(' ')[0]) || 'Student'
  const pending = tests.filter((t) => !t.submitted)
  const done = tests.filter((t) => t.submitted)
  const [next, ...rest] = pending
  const isWritten = (t) => Number(t.total_marks) > Number(t.objective_marks)

  return (
    <StudentShell>
      <header className="animate-fade-up flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Logo size={22} animate /> {APP_NAME}
        </span>
        <span className="text-xs font-medium text-cornflower">{student?.class_name}</span>
      </header>

      <div className="mt-8">
        <p className="animate-fade-up text-sm text-mute">{greeting()}</p>
        <h1 className="text-5xl font-semibold leading-tight tracking-tight">
          <RiseText text={first} />
        </h1>
      </div>

      <div className="mt-6 flex gap-3">
        <Stat label="To do" value={pending.length} delay={150} />
        <Stat label="Done" value={done.length} delay={230} />
      </div>

      {error && <p className="mt-4 rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : next ? (
        <>
          {/* Up next */}
          <Link
            to={`/student/tests/${next.id}`}
            style={{ animationDelay: '300ms' }}
            className="sheen animate-fade-up relative mt-3 block overflow-hidden rounded-3xl bg-cornflower p-5 text-ink transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium">Up next</p>
              <div className="flex gap-1.5">
                {isWritten(next) && (
                  <span className="rounded-full bg-ink/10 px-2.5 py-0.5 text-xs font-medium">Written</span>
                )}
                {next.duration_minutes && (
                  <span className="flex items-center gap-1 rounded-full bg-ink px-2.5 py-0.5 text-xs font-medium text-white">
                    <Timer size={11} /> {next.duration_minutes} min
                  </span>
                )}
              </div>
            </div>
            <h2 className="mt-1 text-3xl font-semibold leading-tight">{next.title}</h2>
            <p className="mt-1 text-sm">
              {plural(next.question_count, 'question')} · {next.total_marks} marks
            </p>
            <span className="mt-5 flex items-center justify-between rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
              Start test <ArrowRight size={18} />
            </span>
          </Link>

          {rest.length > 0 && (
            <>
              <h2 className="animate-fade-up mt-7 text-sm font-medium text-mute" style={{ animationDelay: '380ms' }}>
                Also waiting
              </h2>
              <div className="mt-2 space-y-2">
                {rest.map((t, i) => (
                  <Link
                    key={t.id}
                    to={`/student/tests/${t.id}`}
                    style={{ animationDelay: `${440 + i * 70}ms` }}
                    className="animate-fade-up flex items-center justify-between gap-3 rounded-2xl bg-ink-soft p-4 transition active:scale-[0.98] hover:bg-ink-raised"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-base font-medium">{t.title}</p>
                      <p className="mt-0.5 text-xs text-mute">
                        {plural(t.question_count, 'question')} · {t.total_marks} marks
                        {isWritten(t) ? ' · written' : ''}
                      </p>
                    </div>
                    {t.duration_minutes ? (
                      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-cornflower">
                        <Timer size={12} /> {t.duration_minutes} min
                      </span>
                    ) : (
                      <ArrowRight size={18} className="shrink-0 text-mute" />
                    )}
                  </Link>
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="animate-fade-up mt-3 rounded-3xl bg-ink-soft p-8 text-center" style={{ animationDelay: '300ms' }}>
          <span className="animate-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cornflower">
            <svg viewBox="0 0 24 24" className="h-9 w-9">
              <path
                className="tick-draw"
                pathLength="1"
                d="M5 12.5l4.5 4.5L19 7"
                fill="none"
                stroke="#050505"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animationDelay: '0.5s' }}
              />
            </svg>
          </span>
          <h2 className="mt-4 text-2xl font-semibold">All caught up</h2>
          <p className="mt-1 text-sm text-mute">
            {tests.length === 0
              ? 'Your teacher has not published a test for your class yet.'
              : 'You have finished every test. Your marks are under Scores.'}
          </p>
        </div>
      )}

      {done.length > 0 && (
        <Link
          to="/student/scores"
          className="animate-fade-up mt-6 flex items-center justify-between rounded-2xl bg-ink-soft p-4 transition active:scale-[0.98] hover:bg-ink-raised"
          style={{ animationDelay: '520ms' }}
        >
          <span className="text-sm font-medium">See your scores ({done.length})</span>
          <ArrowRight size={18} className="text-cornflower" />
        </Link>
      )}
    </StudentShell>
  )
}