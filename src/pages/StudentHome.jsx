import { Link } from 'react-router-dom'
import { FileText, Loader2, ArrowRight, Clock, CheckCircle2, Sparkles, PenLine } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import useCountUp from '../lib/useCountUp'
import useStudentTests from '../lib/useStudentTests'
import { getStudent } from '../lib/student'

const symbols = [
  { s: '∫', top: '-6%', left: '62%', delay: '0s', size: 'text-7xl' },
  { s: 'π', top: '48%', left: '82%', delay: '1s', size: 'text-6xl' },
  { s: 'Σ', top: '58%', left: '50%', delay: '2s', size: 'text-5xl' },
]

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function Stat({ label, value }) {
  const shown = useCountUp(value, 800)
  return (
    <div className="flex-1 rounded-2xl bg-white/10 p-3 backdrop-blur">
      <p className="text-3xl font-bold">{Math.round(shown)}</p>
      <p className="text-xs uppercase tracking-widest text-paper/60">{label}</p>
    </div>
  )
}

export default function StudentHome() {
  const { tests, loading, error } = useStudentTests()
  const student = getStudent()
  const first = (student?.name ?? '').split(' ')[0]
  const pending = tests.filter((t) => !t.submitted)
  const done = tests.filter((t) => t.submitted)

  return (
    <StudentShell>
      {/* Hero */}
      <div
        className="animate-fade-up relative overflow-hidden rounded-3xl bg-ink p-6 text-paper shadow-xl shadow-ink/20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 15% 10%, rgb(100 149 237 / 0.4), transparent 50%), radial-gradient(circle at 90% 95%, rgb(100 149 237 / 0.25), transparent 50%)',
        }}
      >
        {symbols.map((x) => (
          <span
            key={x.s}
            className={`animate-float pointer-events-none absolute select-none font-serif text-cornflower/25 ${x.size}`}
            style={{ top: x.top, left: x.left, animationDelay: x.delay }}
          >
            {x.s}
          </span>
        ))}
        <p className="relative flex items-center gap-2 text-sm text-paper/70">
          <Sparkles size={14} className="text-cornflower" /> {greeting()}
        </p>
        <h1 className="relative mt-1 text-4xl font-bold">{first || 'Student'}</h1>
        <p className="relative mt-1 text-paper/60">{student?.class_name}</p>
        <div className="relative mt-5 flex gap-3">
          <Stat label="To do" value={pending.length} />
          <Stat label="Done" value={done.length} />
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : pending.length === 0 ? (
        <div className="animate-fade-up mt-8 rounded-3xl border border-ink/10 bg-white/70 p-8 text-center">
          <div className="animate-pulse-soft mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cornflower text-ink">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">All caught up</h2>
          <p className="mt-1 text-ink/60">
            {tests.length === 0
              ? 'Your teacher has not published a test for your class yet.'
              : 'You have finished every test. Check your Scores tab.'}
          </p>
        </div>
      ) : (
        <>
          <h2 className="mt-8 text-sm font-semibold uppercase tracking-widest text-ink/50">Waiting for you</h2>
          <div className="mt-3 space-y-3">
            {pending.map((t, i) => {
              const written = Number(t.total_marks) > Number(t.objective_marks)
              return (
                <Link
                  key={t.id}
                  to={`/student/tests/${t.id}`}
                  style={{ animationDelay: `${i * 80}ms` }}
                  className="animate-fade-up group relative block overflow-hidden rounded-2xl border border-ink/10 bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-cornflower hover:shadow-xl hover:shadow-cornflower/20 active:scale-[0.98]"
                >
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-cornflower" />
                  <div className="flex items-center gap-3 pl-2">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink text-cornflower transition-transform duration-300 group-hover:rotate-6">
                      <FileText size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-lg font-semibold text-ink">{t.title}</h3>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        <span className="rounded-full bg-paper-dark px-2.5 py-0.5 font-medium text-ink/70">
                          {t.question_count} questions
                        </span>
                        <span className="rounded-full bg-paper-dark px-2.5 py-0.5 font-medium text-ink/70">
                          {t.total_marks} marks
                        </span>
                        {written && (
                          <span className="flex items-center gap-1 rounded-full bg-cornflower-light px-2.5 py-0.5 font-medium text-ink">
                            <PenLine size={11} /> Written
                          </span>
                        )}
                      </div>
                      {t.due_at && (
                        <p className="mt-1.5 flex items-center gap-1 text-xs text-ink/50">
                          <Clock size={12} /> Due {new Date(t.due_at).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cornflower text-ink transition-transform duration-300 group-hover:translate-x-1">
                      <ArrowRight size={18} />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </StudentShell>
  )
}