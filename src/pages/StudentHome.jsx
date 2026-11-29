import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, Loader2, CheckCircle2, ArrowRight, Clock } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import { getStudent, clearStudent, studentRpc } from '../lib/student'

export default function StudentHome() {
  const navigate = useNavigate()
  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!getStudent()) {
      navigate('/student', { replace: true })
      return
    }
    studentRpc('student_tests')
      .then(setTests)
      .catch((err) => {
        if (err.message.includes('Invalid login')) {
          clearStudent()
          navigate('/student', { replace: true })
        } else setError(err.message)
      })
      .finally(() => setLoading(false))
  }, [navigate])

  return (
    <StudentShell>
      <div className="animate-fade-up">
        <p className="text-sm font-semibold uppercase tracking-widest text-cornflower-dark">Your work</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Tests</h1>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : tests.length === 0 ? (
        <div className="animate-fade-up mt-8 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cornflower-light text-cornflower-dark">
            <FileText size={28} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">Nothing to do yet</h2>
          <p className="mt-1 text-ink/60">Your teacher has not published a test for your class.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {tests.map((t, i) => {
            const hasWritten = Number(t.total_marks) > Number(t.objective_marks)
            return (
              <div
                key={t.id}
                style={{ animationDelay: `${i * 60}ms` }}
                className="animate-fade-up rounded-2xl border border-ink/10 bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-cornflower">
                    <FileText size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold text-ink">{t.title}</h3>
                    <p className="text-sm text-ink/60">
                      {t.question_count} questions · {t.total_marks} marks
                    </p>
                    {t.due_at && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-ink/50">
                        <Clock size={12} /> Due {new Date(t.due_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                {t.submitted ? (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-cornflower-light/60 p-3 text-sm text-ink">
                    <CheckCircle2 size={18} className="shrink-0 text-cornflower-dark" />
                    <span>
                      Submitted ·{' '}
                      <strong>
                        {t.score} / {hasWritten ? t.objective_marks : t.total_marks}
                      </strong>
                      {hasWritten && ' on the objective part. Written answers are marked by your teacher.'}
                    </span>
                  </div>
                ) : (
                  <Link
                    to={`/student/tests/${t.id}`}
                    className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft"
                  >
                    Start test <ArrowRight size={18} />
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      )}
    </StudentShell>
  )
}