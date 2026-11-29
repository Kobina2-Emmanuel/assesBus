import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Download, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import MathText from '../components/MathText'

const letters = ['A', 'B', 'C', 'D']

export default function TestPrint() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const guide = params.get('mode') === 'guide'
  const [test, setTest] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const [t, q] = await Promise.all([
        supabase.from('tests').select('id, title, classes(name)').eq('id', id).single(),
        supabase.from('questions').select('*').eq('test_id', id).order('position'),
      ])
      if (t.error || q.error) setError((t.error || q.error).message)
      else {
        setTest(t.data)
        setQuestions(q.data)
      }
      setLoading(false)
    }
    load()
  }, [id])

  // The browser uses the page title as the default PDF file name
  useEffect(() => {
    if (test) document.title = `${test.title} - ${guide ? 'Marking guide' : 'Questions'}`
  }, [test, guide])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-cornflower">
        <Loader2 className="animate-spin" size={28} />
      </div>
    )
  }

  if (!test) {
    return (
      <div className="p-6">
        <Link to="/tests" className="text-cornflower-dark hover:underline">Back to tests</Link>
        <p className="mt-4">{error || 'Test not found.'}</p>
      </div>
    )
  }

  const totalMarks = questions.reduce((sum, q) => sum + Number(q.max_marks), 0)

  return (
    <div className="min-h-screen bg-paper-dark print:bg-white">
      {/* Toolbar: hidden when printing */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-ink p-3 text-paper print:hidden">
        <Link to={`/tests/${id}`} className="flex items-center gap-2 text-sm hover:text-cornflower">
          <ArrowLeft size={16} /> Back
        </Link>

        <div className="flex gap-1 rounded-lg bg-white/10 p-1">
          <button
            onClick={() => setParams({})}
            className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
              !guide ? 'bg-cornflower text-ink' : 'text-paper/70 hover:text-paper'
            }`}
          >
            Question paper
          </button>
          <button
            onClick={() => setParams({ mode: 'guide' })}
            className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
              guide ? 'bg-cornflower text-ink' : 'text-paper/70 hover:text-paper'
            }`}
          >
            Marking guide
          </button>
        </div>

        <button
          onClick={() => window.print()}
          className="ml-auto flex items-center gap-2 rounded-lg bg-cornflower px-4 py-2 text-sm font-semibold text-ink transition hover:bg-cornflower-dark"
        >
          <Download size={16} /> Download PDF
        </button>
      </div>

      <p className="mx-auto mt-3 max-w-3xl px-4 text-xs text-ink/60 print:hidden">
        In the print window, set the destination to "Save as PDF". Turn off "Headers and footers" for a clean page.
      </p>

      {/* The paper */}
      <main className="mx-auto my-4 max-w-3xl bg-white p-8 text-black shadow print:my-0 print:max-w-none print:p-0 print:shadow-none">
        <header className="border-b-2 border-black pb-4">
          <h1 className="text-3xl font-bold">{test.title}</h1>
          <p className="mt-1 text-sm">
            {test.classes?.name} · {questions.length} questions · {totalMarks} marks
            {guide && <span className="ml-2 font-bold uppercase tracking-wide">· Marking guide</span>}
          </p>
          {!guide && (
            <div className="mt-4 flex gap-6 text-sm">
              <p className="flex-1 border-b border-black pb-0.5">Name:</p>
              <p className="w-40 border-b border-black pb-0.5">Date:</p>
            </div>
          )}
        </header>

        <div className="mt-6 space-y-6">
          {questions.map((q, i) => (
            <section key={q.id} className="break-inside-avoid">
              <div className="flex items-start gap-3">
                <span className="font-bold">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <MathText text={q.body} />
                </div>
                <span className="shrink-0 text-sm font-semibold">
                  [{q.max_marks} mark{q.max_marks > 1 ? 's' : ''}]
                </span>
              </div>

              {/* Objective questions */}
              {Array.isArray(q.options) && q.options.length > 0 && (
                <ul className="mt-2 space-y-1 pl-8">
                  {q.options.map((o, idx) => {
                    const right = guide && String(idx) === q.correct_answer
                    return (
                      <li key={idx} className={`flex gap-2 ${right ? 'font-bold' : ''}`}>
                        <span>{letters[idx]}.</span>
                        <MathText text={o} />
                        {right && <span>✓</span>}
                      </li>
                    )
                  })}
                </ul>
              )}

              {/* Theory and worked: answer space on the paper, scheme in the guide */}
              {!guide && !(Array.isArray(q.options) && q.options.length > 0) && (
                <div
                  className="mt-3 ml-8 rounded border border-dashed border-black/40"
                  style={{ height: `${Math.min(Math.max(Number(q.max_marks), 2) * 30, 240)}px` }}
                />
              )}

              {guide && q.marking_scheme?.steps?.length > 0 && (
                <div className="mt-2 ml-8 text-sm">
                  <p className="font-bold">Marking scheme</p>
                  <ul className="mt-1 space-y-1">
                    {q.marking_scheme.steps.map((s, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="shrink-0 font-bold">[{s.marks}]</span>
                        <MathText text={s.text} />
                      </li>
                    ))}
                  </ul>
                  {q.marking_scheme.final_answer && (
                    <p className="mt-1">
                      <span className="font-bold">Answer: </span>
                      <MathText text={q.marking_scheme.final_answer} />
                    </p>
                  )}
                </div>
              )}

              {guide && Array.isArray(q.options) && q.options.length > 0 && (
                <p className="mt-1 pl-8 text-sm font-bold">
                  Answer: {letters[Number(q.correct_answer)]}
                </p>
              )}
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}