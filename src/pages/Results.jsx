import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import { Download, Loader2, BarChart3, Users, Trophy, Percent, Info } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Results() {
  const [tests, setTests] = useState([])
  const [testId, setTestId] = useState('')
  const [rows, setRows] = useState([])
  const [totalMarks, setTotalMarks] = useState(0)
  const [hasWritten, setHasWritten] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingRows, setLoadingRows] = useState(false)
  const [error, setError] = useState('')

  const test = tests.find((t) => t.id === testId)

  useEffect(() => {
    supabase
      .from('tests')
      .select('id, title, class_id, classes(name)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else {
          setTests(data)
          setTestId(data[0]?.id ?? '')
        }
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (!test) return
    setLoadingRows(true)
    Promise.all([
      supabase.from('students').select('id, name').eq('class_id', test.class_id).order('name'),
      supabase.from('submissions').select('student_id, total_score, submitted_at').eq('test_id', test.id),
      supabase.from('questions').select('kind, max_marks').eq('test_id', test.id),
    ]).then(([st, su, qu]) => {
      const err = st.error || su.error || qu.error
      if (err) {
        setError(err.message)
        setLoadingRows(false)
        return
      }
      const total = qu.data.reduce((sum, q) => sum + Number(q.max_marks), 0)
      const bySub = new Map(su.data.map((s) => [s.student_id, s]))
      setTotalMarks(total)
      setHasWritten(qu.data.some((q) => q.kind !== 'objective'))
      setRows(
        st.data.map((s) => {
          const sub = bySub.get(s.id)
          const score = sub ? Number(sub.total_score ?? 0) : null
          return {
            id: s.id,
            name: s.name,
            submitted: !!sub,
            score,
            percent: sub && total > 0 ? Math.round((score / total) * 1000) / 10 : null,
            at: sub?.submitted_at ?? null,
          }
        })
      )
      setError('')
      setLoadingRows(false)
    })
  }, [testId, tests])

  const done = rows.filter((r) => r.submitted)
  const average = done.length ? Math.round((done.reduce((s, r) => s + r.percent, 0) / done.length) * 10) / 10 : 0
  const highest = done.length ? Math.max(...done.map((r) => r.score)) : 0

  function exportCsv() {
    const csv = Papa.unparse(
      rows.map((r) => ({
        Name: r.name,
        Class: test.classes?.name ?? '',
        Test: test.title,
        Status: r.submitted ? 'Submitted' : 'Not submitted',
        Score: r.submitted ? r.score : '',
        'Out of': totalMarks,
        Percentage: r.submitted ? r.percent : '',
        'Submitted at': r.at ? new Date(r.at).toLocaleString() : '',
      }))
    )
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${test.classes?.name ?? 'class'} - ${test.title} - results.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const stats = [
    { icon: Users, label: 'Submitted', value: `${done.length} / ${rows.length}` },
    { icon: Percent, label: 'Average', value: done.length ? `${average}%` : '-' },
    { icon: Trophy, label: 'Highest', value: done.length ? `${highest} / ${totalMarks}` : '-' },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <div className="animate-fade-up flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-cornflower-dark">Scores</p>
          <h1 className="mt-1 text-4xl font-bold text-ink">Results</h1>
        </div>
        <button
          onClick={exportCsv}
          disabled={!rows.length}
          className="flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-40"
        >
          <Download size={18} /> Export CSV
        </button>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : tests.length === 0 ? (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cornflower-light text-cornflower-dark">
            <BarChart3 size={28} />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-ink">No tests yet</h2>
          <p className="mt-1 text-ink/60">Create and publish a test, and results will show here.</p>
        </div>
      ) : (
        <>
          <select
            value={testId}
            onChange={(e) => setTestId(e.target.value)}
            className="animate-fade-up mt-6 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
          >
            {tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.classes?.name} · {t.title}
              </option>
            ))}
          </select>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {stats.map(({ icon: Icon, label, value }, i) => (
              <div
                key={label}
                style={{ animationDelay: `${i * 60}ms` }}
                className="animate-fade-up flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-4"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-cornflower">
                  <Icon size={20} />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-ink/50">{label}</p>
                  <p className="text-xl font-bold text-ink">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {hasWritten && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-cornflower-light/60 p-3 text-sm text-ink/80">
              <Info size={16} className="mt-0.5 shrink-0" />
              This test has written questions. Scores here count the objective questions only, until written answers are marked.
            </p>
          )}

          {loadingRows ? (
            <div className="mt-10 flex justify-center text-cornflower">
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-ink/10 bg-white">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="bg-paper-dark text-xs uppercase tracking-widest text-ink/60">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-ink/5">
                      <td className="px-4 py-3 font-medium text-ink">{r.name}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.submitted ? 'bg-cornflower-light text-ink' : 'bg-paper-dark text-ink/50'
                          }`}
                        >
                          {r.submitted ? 'Submitted' : 'Not yet'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-ink">
                        {r.submitted ? `${r.score} / ${totalMarks}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-ink">{r.submitted ? `${r.percent}%` : '-'}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-ink/50">
                        No students in this class yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}