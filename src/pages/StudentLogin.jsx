import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, User, KeyRound, School, Loader2, ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getStudent, saveStudent } from '../lib/student'

const symbols = [
  { s: '∫', top: '10%', left: '8%', delay: '0s', size: 'text-6xl' },
  { s: 'π', top: '18%', left: '80%', delay: '1s', size: 'text-7xl' },
  { s: 'Σ', top: '70%', left: '12%', delay: '2s', size: 'text-5xl' },
  { s: '√', top: '78%', left: '78%', delay: '0.5s', size: 'text-6xl' },
]

const inputCls =
  'w-full rounded-xl border border-ink/15 bg-white py-3 pl-10 pr-4 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20'

export default function StudentLogin() {
  const navigate = useNavigate()
  const [classes, setClasses] = useState([])
  const [classId, setClassId] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (getStudent()) {
      navigate('/student/tests', { replace: true })
      return
    }
    supabase.rpc('student_classes').then(({ data, error }) => {
      if (error) setError(error.message)
      else setClasses(data ?? [])
      setLoading(false)
    })
  }, [navigate])

  async function submit(e) {
    e.preventDefault()
    if (!classId) return setError('Choose your class first.')
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('student_login', {
      p_class: classId,
      p_name: name,
      p_code: code,
    })
    if (error) {
      setError(
        error.message.includes('Invalid login')
          ? 'Wrong name or code for that class. Check the spelling and try again.'
          : error.message
      )
    } else {
      saveStudent({ id: data.id, code: code.trim(), name: data.name, class_name: data.class_name })
      navigate('/student/tests')
    }
    setBusy(false)
  }

  return (
    <div className="paper-dots relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {symbols.map((x) => (
        <span
          key={x.s}
          className={`animate-float pointer-events-none absolute select-none font-serif text-cornflower/25 ${x.size}`}
          style={{ top: x.top, left: x.left, animationDelay: x.delay }}
        >
          {x.s}
        </span>
      ))}

      <form
        onSubmit={submit}
        className="animate-fade-up relative w-full max-w-sm space-y-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-xl shadow-ink/5"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-cornflower">
          <GraduationCap size={30} />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-ink">Student login</h1>
          <p className="mt-1 text-ink/60">Choose your class, then enter your name and code.</p>
        </div>

        <div className="relative">
          <School size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            disabled={loading}
            className={inputCls}
          >
            <option value="">{loading ? 'Loading classes...' : 'Select your class'}</option>
            {classes.map((c) => (
              <option key={c.class_id} value={c.class_id}>{c.class_name}</option>
            ))}
          </select>
        </div>

        <div className="relative">
          <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Your full name"
            autoComplete="off"
            className={inputCls}
          />
        </div>

        <div className="relative">
          <KeyRound size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="Your code"
            inputMode="numeric"
            autoComplete="off"
            className={inputCls}
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <button
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink p-3 font-semibold text-paper shadow-lg shadow-ink/20 transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
          Continue
        </button>

        <a href="/" className="block text-center text-sm text-ink/50 hover:underline">
          Teacher? Log in here
        </a>
      </form>
    </div>
  )
}