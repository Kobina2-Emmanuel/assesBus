import { useState } from 'react'
import { GraduationCap, Mail, Lock, User, Eye, EyeOff, Loader2, Ticket } from 'lucide-react'
import { supabase } from '../lib/supabase'

const symbols = [
  { s: '∫', top: '8%', left: '12%', delay: '0s', size: 'text-6xl' },
  { s: 'π', top: '22%', left: '70%', delay: '1s', size: 'text-7xl' },
  { s: 'Σ', top: '48%', left: '18%', delay: '2s', size: 'text-5xl' },
  { s: '√', top: '62%', left: '62%', delay: '0.5s', size: 'text-6xl' },
  { s: '∞', top: '82%', left: '28%', delay: '1.5s', size: 'text-7xl' },
  { s: 'Δ', top: '75%', left: '82%', delay: '2.5s', size: 'text-5xl' },
]

function Field({ icon: Icon, right, ...props }) {
  return (
    <div className="group relative">
      <Icon
        size={18}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 transition-colors group-focus-within:text-cornflower-dark"
      />
      <input
        {...props}
        className="w-full rounded-xl border border-ink/15 bg-white py-3 pl-10 pr-10 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
      />
      {right}
    </div>
  )
}

export default function Login() {
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [invite, setInvite] = useState('')

  const isLogin = mode === 'login'

  async function submit(e) {
  e.preventDefault()
  setBusy(true)
  setError('')
  setNotice('')

  if (isLogin) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
  } else {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, invite_code: invite.trim() } },
    })
    if (error) {
      setError(
        error.message.toLowerCase().includes('database error')
          ? 'That invite code is invalid or has already been used.'
          : error.message
      )
    } else if (!data.session) {
      setNotice('Account created. Check your email to confirm it, then log in.')
    }
  }
  setBusy(false)
}
  return (
    <div className="flex min-h-screen bg-paper">
      {/* Showcase panel: laptops only */}
      <div
        className="relative hidden flex-1 overflow-hidden bg-ink lg:block"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 15%, rgb(100 149 237 / 0.35), transparent 45%), radial-gradient(circle at 85% 85%, rgb(100 149 237 / 0.22), transparent 50%)',
        }}
      >
        {symbols.map((x) => (
          <span
            key={x.s}
            className={`animate-float absolute select-none font-serif text-cornflower/25 ${x.size}`}
            style={{ top: x.top, left: x.left, animationDelay: x.delay }}
          >
            {x.s}
          </span>
        ))}
        <div className="animate-fade-up relative flex h-full flex-col justify-center px-16 text-paper">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-cornflower text-ink shadow-xl shadow-cornflower/30">
            <GraduationCap size={34} />
          </div>
          <h1 className="text-5xl font-bold leading-tight">
            Mark smarter,<br />
            <span className="text-cornflower">not harder.</span>
          </h1>
          <p className="mt-4 max-w-md text-lg text-paper/60">
            Create tests, let AI draft the marking, review the scores, and export everything in one click.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="paper-dots flex w-full flex-col lg:w-[480px]">
        <div className="flex items-center gap-3 bg-ink p-5 text-paper lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cornflower text-ink">
            <GraduationCap size={20} />
          </div>
          <span className="text-lg font-semibold">Assessment</span>
        </div>

        <div className="flex flex-1 items-center justify-center p-6">
          <form onSubmit={submit} className="w-full max-w-sm space-y-4">
            <div className="animate-fade-up">
              <h2 className="text-3xl font-bold text-ink">
                {isLogin ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1 text-ink/60">
                {isLogin ? 'Log in to manage your classes.' : 'Register as a teacher to get started.'}
              </p>
            </div>

            {!isLogin && (
              <div className="animate-fade-up" style={{ animationDelay: '0.05s' }}>
                <Field
                  icon={User} type="text" required placeholder="Full name"
                  value={fullName} onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}
            {!isLogin && (
  <div className="animate-fade-up" style={{ animationDelay: '0.08s' }}>
    <Field
      icon={Ticket} type="text" required placeholder="Invite code"
      value={invite} onChange={(e) => setInvite(e.target.value)}
    />
  </div>
)}

            <div className="animate-fade-up" style={{ animationDelay: '0.1s' }}>
              <Field
                icon={Mail} type="email" required placeholder="Email address"
                value={email} onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="animate-fade-up" style={{ animationDelay: '0.15s' }}>
              <Field
                icon={Lock} type={show ? 'text' : 'password'} required minLength={6}
                placeholder="Password (6+ characters)"
                value={password} onChange={(e) => setPassword(e.target.value)}
                right={
                  <button
                    type="button" onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink"
                    aria-label="Show or hide password"
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
            </div>

            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
            {notice && <p className="rounded-lg bg-cornflower-light p-3 text-sm text-ink">{notice}</p>}

            <button
              disabled={busy}
              className="animate-fade-up flex w-full items-center justify-center gap-2 rounded-xl bg-ink p-3 font-semibold text-paper shadow-lg shadow-ink/20 transition hover:-translate-y-0.5 hover:bg-ink-soft active:translate-y-0 disabled:opacity-70"
              style={{ animationDelay: '0.2s' }}
            >
              {busy && <Loader2 size={18} className="animate-spin" />}
              {isLogin ? 'Log in' : 'Create account'}
            </button>

            <button
              type="button"
              onClick={() => { setMode(isLogin ? 'signup' : 'login'); setError(''); setNotice('') }}
              className="w-full text-sm font-medium text-cornflower-dark hover:underline"
            >
              {isLogin ? 'New teacher? Create an account' : 'Already registered? Log in'}

            </button>
            <a href="/student" className="block text-center text-sm text-ink/50 hover:underline">
  Student? Take a test here
</a>
          </form>
        </div>
      </div>
    </div>
  )
}