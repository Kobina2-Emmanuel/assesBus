import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, KeyRound, School, Loader2, ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getStudent, saveStudent } from '../lib/student'
import useDarkBody from '../lib/useDarkBody'
import Logo from '../components/Logo'
import { APP_NAME } from '../lib/brand'

const fieldCls =
  'w-full rounded-2xl bg-ink-soft py-4 pl-12 pr-4 text-white outline-none ring-1 ring-white/10 transition placeholder:text-mute focus:ring-2 focus:ring-cornflower [color-scheme:dark]'
const iconCls = 'pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute'

export default function StudentLogin() {
  useDarkBody()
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
    <div className="flex min-h-screen flex-col bg-ink text-white">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-10">
        <div className="animate-fade-up flex items-center gap-3">
          <Logo size={44} animate />
          <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
        </div>

        <h1 className="animate-fade-up mt-10 text-5xl font-semibold leading-[1.05] tracking-tight" style={{ animationDelay: '80ms' }}>
          Welcome<br />back<span className="text-cornflower">.</span>
        </h1>
        <p className="animate-fade-up mt-3 text-mute" style={{ animationDelay: '140ms' }}>
          Pick your class, then enter your name and code.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-3">
          <div className="animate-fade-up relative" style={{ animationDelay: '200ms' }}>
            <School size={18} className={iconCls} />
            <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={loading} className={`${fieldCls} appearance-none`}>
              <option value="">{loading ? 'Loading classes...' : 'Select your class'}</option>
              {classes.map((c) => (
                <option key={c.class_id} value={c.class_id}>
                  {c.class_name}
                </option>
              ))}
            </select>
          </div>

          <div className="animate-fade-up relative" style={{ animationDelay: '260ms' }}>
            <User size={18} className={iconCls} />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Your full name"
              autoComplete="off"
              className={fieldCls}
            />
          </div>

          <div className="animate-fade-up relative" style={{ animationDelay: '320ms' }}>
            <KeyRound size={18} className={iconCls} />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              placeholder="Your code"
              inputMode="numeric"
              autoComplete="off"
              className={fieldCls}
            />
          </div>

          {error && <p className="rounded-2xl bg-red-500/15 p-3 text-sm text-red-300">{error}</p>}

          <button
            disabled={busy}
            className="animate-fade-up flex w-full items-center justify-center gap-2 rounded-full bg-cornflower px-5 py-4 font-semibold text-ink transition hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
            style={{ animationDelay: '380ms' }}
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
            Continue
          </button>
        </form>

        <a href="/" className="mt-8 text-center text-sm text-mute hover:text-white">
          Teacher? Log in here
        </a>
      </div>
    </div>
  )
}