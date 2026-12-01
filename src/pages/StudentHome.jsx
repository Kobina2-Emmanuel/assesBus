import { Link } from 'react-router-dom'
import { ArrowRight, Loader2, Timer } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import Logo from '../components/Logo'
import Reveal from '../components/Reveal'
import Ticker from '../components/Ticker'
import RegisterStrip from '../components/RegisterStrip'
import useCountUp from '../lib/useCountUp'
import useStudentTests from '../lib/useStudentTests'
import { getStudent } from '../lib/student'
import { APP_NAME } from '../lib/brand'

const titleCase = (s = '') => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
const chip = 'border border-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider'
const isNew = (t) => t.created_at && Date.now() - new Date(t.created_at).getTime() < 3 * 86400000

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning,'
  if (h < 17) return 'Good afternoon,'
  return 'Good evening,'
}

function RiseText({ text, delay = 0.2, step = 0.05 }) {
  return (
    <span aria-label={text}>
      {text.split('').map((ch, i) => (
        <span key={i} aria-hidden="true" className="-mb-[0.2em] inline-block overflow-hidden pb-[0.2em] align-bottom">
          <span className="rise inline-block" style={{ animationDelay: `${delay + i * step}s` }}>
            {ch}
          </span>
        </span>
      ))}
    </span>
  )
}

function Stat({ label, value }) {
  const shown = useCountUp(value, 800)
  return (
    <div className="flex-1 px-4 py-4 first:pl-0">
      <p className="font-display text-6xl font-extrabold leading-none tabular-nums text-ink">{Math.round(shown)}</p>
      <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-widest text-ink/60">{label}</p>
    </div>
  )
}

function SectionHead({ children }) {
  return (
    <Reveal className="mt-10">
      <div className="relative flex items-center gap-3 pb-1">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-ink">{children}</h2>
        <span className="draw-x h-px flex-1 bg-ink" />
      </div>
    </Reveal>
  )
}

export default function StudentHome() {
  const { tests, loading, error } = useStudentTests()
  const student = getStudent()
  const first = titleCase((student?.name ?? '').split(' ')[0]) || 'Student'
  const pending = tests.filter((t) => !t.submitted)
  const done = tests.filter((t) => t.submitted)
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })

  const ticker = [
    `${pending.length} ${pending.length === 1 ? 'test' : 'tests'} waiting`,
    'Stay on the page during a test',
    'Assess. Mark. Grow.',
    student?.class_name ?? '',
  ].filter(Boolean)

  return (
    <StudentShell banner={<Ticker items={ticker} />}>
      {/* Masthead */}
      <header className="animate-fade-up flex items-center justify-between border-b-2 border-ink pb-3">
        <span className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-ink">
          <Logo size={24} animate /> {APP_NAME}
        </span>
        <span className="text-right font-mono text-[11px] font-bold uppercase leading-tight tracking-widest text-ink/60">
          {student?.class_name}
          <br />
          {today}
        </span>
      </header>

      {/* Greeting */}
      <div className="mt-8">
        <p className="animate-fade-up text-ink/60" style={{ animationDelay: '60ms' }}>
          {greeting()}
        </p>
        <h1 className="mt-1 font-display text-6xl font-extrabold leading-none tracking-tight text-ink">
          <span className="hl" style={{ animationDelay: `${0.2 + first.length * 0.05 + 0.25}s` }}>
            <RiseText text={first} />
          </span>
        </h1>
      </div>

      {/* Numbers */}
      <div className="animate-fade-up mt-8 flex divide-x divide-ink border-y-2 border-ink" style={{ animationDelay: '120ms' }}>
        <Stat label="To do" value={pending.length} />
        <Stat label="Done" value={done.length} />
      </div>

      <RegisterStrip tests={tests} />

      {error && <p className="mt-6 border-l-4 border-ink bg-paper-dark p-3 text-sm text-ink">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-ink">
          <Loader2 className="animate-spin" size={26} />
        </div>
      ) : pending.length === 0 ? (
        <div className="animate-fade-up mt-12">
          <span className="relative mb-5 flex h-16 w-16 items-center justify-center border-2 border-ink">
            <span className="box-fill absolute inset-0 bg-cornflower" style={{ animationDelay: '0.4s' }} />
            <svg viewBox="0 0 24 24" className="relative h-9 w-9">
              <path
                className="tick-draw"
                pathLength="1"
                d="M5 12.5l4.5 4.5L19 7"
                fill="none"
                stroke="#050505"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animationDelay: '0.6s' }}
              />
            </svg>
          </span>
          <p className="font-display text-4xl font-extrabold leading-tight text-ink">
            All caught up<span className="text-cornflower">.</span>
          </p>
          <p className="mt-2 max-w-sm text-ink/60">
            {tests.length === 0
              ? 'Your teacher has not published a test for your class yet.'
              : 'You have finished every test. Your marks are under Scores.'}
          </p>
        </div>
      ) : (
        <>
          <SectionHead>To do</SectionHead>
          <div>
            {pending.map((t, i) => {
              const written = Number(t.total_marks) > Number(t.objective_marks)
              return (
                <Reveal key={t.id} delay={Math.min(i, 6) * 0.07}>
                  <div className="relative">
                    <Link to={`/student/tests/${t.id}`} className="row group flex items-start gap-4 py-5">
                      <span className="pt-2 font-mono text-sm font-bold text-ink/40 transition-colors group-hover:text-ink">
                        {String(i + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-ink transition-transform duration-300 group-hover:translate-x-1.5">
                            {t.title}
                          </h3>
                          {isNew(t) && (
                            <span
                              className="stamp border-2 border-cornflower-dark px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-cornflower-dark"
                              style={{ '--sd': `${0.5 + i * 0.1}s` }}
                            >
                              New
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className={chip}>
                            {t.question_count} {Number(t.question_count) === 1 ? 'question' : 'questions'}
                          </span>
                          <span className={chip}>{t.total_marks} marks</span>
                          {written && <span className={`${chip} bg-ink text-white`}>Written</span>}
                          {t.duration_minutes && (
                            <span className={`${chip} flex items-center gap-1 bg-cornflower`}>
                              <Timer size={10} /> {t.duration_minutes} min
                            </span>
                          )}
                          {t.due_at && <span className={chip}>Due {new Date(t.due_at).toLocaleDateString()}</span>}
                        </div>
                      </div>

                      <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center border-2 border-ink text-ink transition-colors duration-300 group-hover:bg-ink group-hover:text-white">
                        <ArrowRight size={20} className="transition-transform duration-300 group-hover:-rotate-45" />
                      </span>
                    </Link>
                    <span className="draw-x absolute inset-x-0 bottom-0 h-px bg-ink" />
                  </div>
                </Reveal>
              )
            })}
          </div>
        </>
      )}

      {done.length > 0 && (
        <Reveal className="mt-10">
          <div className="relative">
            <Link to="/student/scores" className="row group flex items-center justify-between py-4">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-ink">
                See your scores ({done.length})
              </span>
              <ArrowRight size={20} className="transition-transform duration-300 group-hover:translate-x-1.5" />
            </Link>
            <span className="draw-x absolute inset-x-0 bottom-0 h-px bg-ink" />
            <span className="draw-x absolute inset-x-0 top-0 h-px bg-ink" />
          </div>
        </Reveal>
      )}
    </StudentShell>
  )
}