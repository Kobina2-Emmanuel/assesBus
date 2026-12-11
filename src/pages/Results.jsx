import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import {
  Download, Loader2, BarChart3, Users, Trophy, Percent, Info, Archive,
  RotateCcw, CheckCircle2, AlertTriangle,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const STATUS = {
  submitted: { text: 'Submitted', cls: 'bg-cornflower-light text-ink' },
  ended: { text: 'Time ended', cls: 'bg-amber-100 text-amber-800' },
  progress: { text: 'In progress', cls: 'bg-ink text-white' },
  none: { text: 'Not yet', cls: 'bg-paper-dark text-ink/50' },
}

export default function Results() {
  const [live, setLive] = useState([])
  const [archived, setArchived] = useState([])
  const [sel, setSel] = useState('')
  const [rows, setRows] = useState([])
  const [totalMarks, setTotalMarks] = useState(0)
  const [hasWritten, setHasWritten] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingRows, setLoadingRows] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyRow, setBusyRow] = useState(null)
  const [refresh, setRefresh] = useState(0)

  const isArchived = sel.startsWith('arch:')
  const selId = sel.slice(sel.indexOf(':') + 1)
  const liveTest = !isArchived ? live.find((t) => t.id === selId) : null
  const archTest = isArchived ? archived.find((t) => t.id === selId) : null
  const className = liveTest ? liveTest.classes?.name : archTest?.class_name
  const testTitle = liveTest ? liveTest.title : archTest?.title

  useEffect(() => {
    Promise.all([
      supabase
        .from('tests')
        .select('id, title, class_id, status, classes(name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('archived_tests')
        .select('id, class_name, title, out_of, archived_at')
        .order('archived_at', { ascending: false }),
    ]).then(([t, a]) => {
      const err = t.error || a.error
      if (err) setError(err.message)
      else {
        setLive(t.data)
        setArchived(a.data)
        setSel(t.data[0] ? `live:${t.data[0].id}` : a.data[0] ? `arch:${a.data[0].id}` : '')
      }
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!sel) return
    let cancelled = false
    const id = sel.slice(sel.indexOf(':') + 1)

    async function run() {
      setLoadingRows(true)

      if (sel.startsWith('arch:')) {
        const at = archived.find((a) => a.id === id)
        const { data, error } = await supabase
          .from('score_records')
          .select('*')
          .eq('archived_test_id', id)
          .order('student_name')
        if (cancelled) return
        if (error) {
          setError(error.message)
          setLoadingRows(false)
          return
        }
        const total = Number(at?.out_of ?? 0)
        setTotalMarks(total)
        setHasWritten(false)
        setRows(
          data.map((r) => {
            const score = r.submitted ? Number(r.score ?? 0) : null
            return {
              id: r.id,
              name: r.student_name,
              submitted: r.submitted,
              status: r.submitted ? 'submitted' : 'none',
              score,
              percent: r.submitted && total > 0 ? Math.round((score / total) * 1000) / 10 : null,
              at: r.submitted_at,
              switches: r.tab_switches ?? 0,
              auto: !!r.auto_submitted,
              retakes: 0,
            }
          })
        )
      } else {
        const t = live.find((x) => x.id === id)
        if (!t) return
        const [st, su, qu, at, rt] = await Promise.all([
          supabase.from('students').select('id, name').eq('class_id', t.class_id).order('name'),
          supabase
            .from('submissions')
            .select('student_id, total_score, submitted_at, tab_switches, auto_submitted')
            .eq('test_id', t.id),
          supabase.from('questions').select('kind, max_marks').eq('test_id', t.id),
          supabase.from('attempts').select('student_id, deadline').eq('test_id', t.id),
          supabase.from('retake_log').select('student_id').eq('test_id', t.id),
        ])
        if (cancelled) return
        const err = st.error || su.error || qu.error || at.error || rt.error
        if (err) {
          setError(err.message)
          setLoadingRows(false)
          return
        }
        const total = qu.data.reduce((sum, q) => sum + Number(q.max_marks), 0)
        const bySub = new Map(su.data.map((s) => [s.student_id, s]))
        const byAttempt = new Map(at.data.map((a) => [a.student_id, a]))
        const retakes = new Map()
        rt.data.forEach((r) => retakes.set(r.student_id, (retakes.get(r.student_id) ?? 0) + 1))

        setTotalMarks(total)
        setHasWritten(qu.data.some((q) => q.kind !== 'objective'))
        setRows(
          st.data.map((s) => {
            const sub = bySub.get(s.id)
            const attempt = byAttempt.get(s.id)
            const ended = !!attempt?.deadline && new Date(attempt.deadline).getTime() + 30000 < Date.now()
            const score = sub ? Number(sub.total_score ?? 0) : null
            return {
              id: s.id,
              name: s.name,
              submitted: !!sub,
              status: sub ? 'submitted' : attempt ? (ended ? 'ended' : 'progress') : 'none',
              score,
              percent: sub && total > 0 ? Math.round((score / total) * 1000) / 10 : null,
              at: sub?.submitted_at ?? null,
              switches: sub?.tab_switches ?? 0,
              auto: !!sub?.auto_submitted,
              retakes: retakes.get(s.id) ?? 0,
            }
          })
        )
      }

      setError('')
      setLoadingRows(false)
    }

    run()
    return () => {
      cancelled = true
    }
  }, [sel, live, archived, refresh])

  async function allowRetake(r) {
    const message =
      r.status === 'submitted'
        ? `Allow ${r.name} to retake this test?\n\nTheir current score (${r.score} / ${totalMarks}) and all their answers will be removed, and they can start the test again from the beginning. This cannot be undone. The old score is kept in the retake history.`
        : r.status === 'progress'
        ? `${r.name} may be working on this test right now. Reset their attempt?\n\nThey will lose their progress and can start again from the beginning.`
        : `Reset ${r.name}'s attempt?\n\nThey will be able to start the test again from the beginning.`
    if (!window.confirm(message)) return

    setBusyRow(r.id)
    setError('')
    setNotice('')
    const { data, error } = await supabase.rpc('allow_retake', { p_test: selId, p_student: r.id })
    if (error) {
      setError(error.message)
      setBusyRow(null)
      return
    }

    // Remove the old answer photos from storage
    const paths = data?.photo_paths ?? []
    for (let i = 0; i < paths.length; i += 100) {
      await supabase.storage.from('answer-photos').remove(paths.slice(i, i + 100))
    }

    setNotice(`${r.name} can now take the test again.`)
    setBusyRow(null)
    setRefresh((n) => n + 1)
  }

  const done = rows.filter((r) => r.submitted)
  const average = done.length ? Math.round((done.reduce((s, r) => s + r.percent, 0) / done.length) * 10) / 10 : 0
  const highest = done.length ? Math.max(...done.map((r) => r.score)) : 0

  function exportCsv() {
    const csv = Papa.unparse(
      rows.map((r) => ({
        Name: r.name,
        Class: className ?? '',
        Test: testTitle ?? '',
        Status: STATUS[r.status].text,
        Score: r.submitted ? r.score : '',
        'Out of': totalMarks,
        Percentage: r.submitted ? r.percent : '',
        'Submitted at': r.at ? new Date(r.at).toLocaleString() : '',
        'Left test page (times)': r.submitted ? r.switches : '',
        'Auto-submitted at time limit': r.submitted ? (r.auto ? 'Yes' : 'No') : '',
        'Retakes allowed': r.retakes,
      }))
    )
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${className ?? 'class'} - ${testTitle ?? 'test'} - results.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const stats = [
    { icon: Users, label: 'Submitted', value: `${done.length} / ${rows.length}` },
    { icon: Percent, label: 'Average', value: done.length ? `${average}%` : '-' },
    { icon: Trophy, label: 'Highest', value: done.length ? `${highest} / ${totalMarks}` : '-' },
  ]

  const nothing = live.length === 0 && archived.length === 0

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
      {notice && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-cornflower-light p-3 text-sm text-ink">
          <CheckCircle2 size={16} className="shrink-0 text-cornflower-dark" /> {notice}
        </p>
      )}

      {loading ? (
        <div className="mt-16 flex justify-center text-cornflower">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : nothing ? (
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
            value={sel}
            onChange={(e) => {
              setSel(e.target.value)
              setNotice('')
            }}
            className="animate-fade-up mt-6 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
          >
            {live.length > 0 && (
              <optgroup label="Active tests">
                {live.map((t) => (
                  <option key={t.id} value={`live:${t.id}`}>
                    {t.classes?.name} · {t.title}
                  </option>
                ))}
              </optgroup>
            )}
            {archived.length > 0 && (
              <optgroup label="Deleted tests (scores kept)">
                {archived.map((a) => (
                  <option key={a.id} value={`arch:${a.id}`}>
                    {a.class_name} · {a.title}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {isArchived && archTest && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-paper-dark p-3 text-sm text-ink/70">
              <Archive size={16} className="mt-0.5 shrink-0" />
              This test was deleted on {new Date(archTest.archived_at).toLocaleDateString()}. Its scores are kept here.
            </p>
          )}

          {liveTest && liveTest.status !== 'published' && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              This test is not published, so students cannot start it or retake it until you publish it again.
            </p>
          )}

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
              This test has written questions. Only approved written marks are counted, so approve them on the Marking page to
              complete the totals.
            </p>
          )}

          {loadingRows ? (
            <div className="mt-10 flex justify-center text-cornflower">
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-ink/10 bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-paper-dark text-xs uppercase tracking-widest text-ink/60">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">%</th>
                    <th className="px-4 py-3 text-right">Left page</th>
                    {!isArchived && <th className="px-4 py-3 text-right">Retake</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-ink/5">
                      <td className="px-4 py-3 font-medium text-ink">
                        {r.name}
                        {r.retakes > 0 && (
                          <span className="ml-2 rounded-full bg-paper-dark px-2 py-0.5 text-[11px] font-semibold text-ink/60">
                            retake {r.retakes}x
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[r.status].cls}`}>
                          {STATUS[r.status].text}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-ink">
                        {r.submitted ? `${r.score} / ${totalMarks}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-ink">{r.submitted ? `${r.percent}%` : '-'}</td>
                      <td className="px-4 py-3 text-right">
                        {r.submitted && r.switches > 0 ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            {r.switches}x
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      {!isArchived && (
                        <td className="px-4 py-3 text-right">
                          {r.status === 'none' ? (
                            <span className="text-ink/30">-</span>
                          ) : (
                            <button
                              onClick={() => allowRetake(r)}
                              disabled={busyRow === r.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-ink/20 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-cornflower hover:bg-cornflower-light disabled:opacity-50"
                            >
                              {busyRow === r.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <RotateCcw size={13} />
                              )}
                              {r.status === 'submitted' ? 'Allow retake' : 'Reset'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-ink/50">
                        No students recorded for this test.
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