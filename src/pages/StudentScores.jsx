import { Loader2, BarChart3, Clock, PenLine } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import ProgressRing from '../components/ProgressRing'
import useCountUp from '../lib/useCountUp'
import useStudentTests from '../lib/useStudentTests'

export default function StudentScores() {
  const { tests, loading, error } = useStudentTests()

  const done = tests
    .filter((t) => t.submitted)
    .map((t) => {
      const total = Number(t.total_marks)
      const objectiveTotal = Number(t.objective_marks)
      const marking = Number(t.awaiting ?? 0) > 0

      // Fully marked: the real score out of the whole test.
      // Still being marked: only the objective part, if there is one.
      const score = marking ? Number(t.objective_score ?? 0) : Number(t.score ?? 0)
      const outOf = marking ? objectiveTotal : total
      const percent = outOf > 0 ? Math.round((score / outOf) * 100) : null

      return { ...t, marking, score, outOf, percent }
    })

  const final = done.filter((t) => !t.marking && t.percent !== null)
  const average = final.length ? Math.round(final.reduce((s, t) => s + t.percent, 0) / final.length) : 0
  const shownAverage = useCountUp(average, 900)

  return (
    <StudentShell>
      <header className="animate-fade-up">
        <h1 className="text-4xl font-semibold tracking-tight">Scores</h1>
        <p className="mt-1 text-sm text-mute">Your marks so far</p>
      </header>

      {error && <p className="mt-4 rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : done.length === 0 ? (
        <div className="animate-fade-up mt-8 rounded-3xl bg-ink-soft p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cornflower/15 text-cornflower">
            <BarChart3 size={26} />
          </span>
          <h2 className="mt-4 text-xl font-semibold">No scores yet</h2>
          <p className="mt-1 text-sm text-mute">Finish a test and your mark will show up here.</p>
        </div>
      ) : (
        <>
          <div className="animate-fade-up mt-6 flex items-center gap-5 rounded-3xl bg-ink-soft p-5" style={{ animationDelay: '100ms' }}>
            <ProgressRing percent={average} size={96} stroke={9}>
              <span className="text-lg">{final.length ? `${Math.round(shownAverage)}%` : '-'}</span>
            </ProgressRing>
            <div>
              <p className="text-xs text-mute">Average</p>
              <p className="text-xl font-semibold">
                {done.length} test{done.length > 1 ? 's' : ''} completed
              </p>
              {done.length > final.length && (
                <p className="mt-1 text-xs text-mute">Tests still being marked are not counted yet.</p>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {done.map((t, i) => (
              <div
                key={t.id}
                style={{ animationDelay: `${180 + i * 70}ms` }}
                className="animate-fade-up flex items-center gap-4 rounded-2xl bg-ink-soft p-4"
              >
                <ProgressRing percent={t.percent ?? 0} size={56} stroke={6}>
                  {t.percent === null ? <Clock size={18} className="text-mute" /> : <span className="text-xs">{t.percent}%</span>}
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-medium">{t.title}</h3>
                  {t.percent === null ? (
                    <p className="text-xs text-mute">Waiting for your teacher to mark it</p>
                  ) : (
                    <p className="text-xs text-mute">
                      {t.score} / {t.outOf} marks
                    </p>
                  )}
                  {t.marking && t.percent !== null && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-cornflower">
                      <PenLine size={11} /> Objective part so far. Written answers are still being marked.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </StudentShell>
  )
}