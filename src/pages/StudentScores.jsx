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

      // Fully marked: show the real score out of the whole test.
      // Still being marked: show only the objective part, if there is one.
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
      <div className="animate-fade-up">
        <p className="text-sm font-semibold uppercase tracking-widest text-cornflower-dark">Your progress</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Scores</h1>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : done.length === 0 ? (
        <div className="animate-fade-up mt-8 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cornflower-light text-cornflower-dark">
            <BarChart3 size={28} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">No scores yet</h2>
          <p className="mt-1 text-ink/60">Finish a test and your score will show up here.</p>
        </div>
      ) : (
        <>
          <div className="animate-fade-up mt-5 flex items-center gap-5 rounded-3xl bg-ink p-5 text-paper shadow-xl shadow-ink/20">
            <div className="text-paper">
              <ProgressRing percent={average} size={96} stroke={9}>
                <span className="text-paper">{final.length ? `${Math.round(shownAverage)}%` : '-'}</span>
              </ProgressRing>
            </div>
            <div>
              <p className="text-sm uppercase tracking-widest text-paper/60">Average</p>
              <p className="text-xl font-bold">
                {done.length} test{done.length > 1 ? 's' : ''} completed
              </p>
              {done.length > final.length && (
                <p className="mt-1 text-xs text-paper/60">
                  Tests still being marked are not in the average yet.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {done.map((t, i) => (
              <div
                key={t.id}
                style={{ animationDelay: `${i * 70}ms` }}
                className="animate-fade-up flex items-center gap-4 rounded-2xl border border-ink/10 bg-white p-4"
              >
                <ProgressRing percent={t.percent ?? 0} size={64}>
                  {t.percent === null ? <Clock size={20} className="text-ink/50" /> : `${t.percent}%`}
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold text-ink">{t.title}</h3>

                  {t.percent === null ? (
                    <p className="text-sm text-ink/60">Waiting for your teacher to mark it</p>
                  ) : (
                    <p className="text-sm text-ink/60">
                      {t.score} / {t.outOf} marks
                    </p>
                  )}

                  {t.marking && t.percent !== null && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink/50">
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