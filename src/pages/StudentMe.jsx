import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, ShieldCheck } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import { getStudent, clearStudent } from '../lib/student'

export default function StudentMe() {
  const navigate = useNavigate()
  const student = getStudent()

  useEffect(() => {
    if (!student) navigate('/student', { replace: true })
  }, [student, navigate])

  if (!student) return null

  function logout() {
    clearStudent()
    navigate('/student')
  }

  return (
    <StudentShell>
      <header className="animate-fade-up">
        <h1 className="text-4xl font-semibold tracking-tight">Me</h1>
      </header>

      <div className="animate-fade-up mt-6 rounded-3xl bg-ink-soft p-6 text-center" style={{ animationDelay: '80ms' }}>
        <div className="animate-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-cornflower text-4xl font-semibold text-ink">
          {student.name.charAt(0).toUpperCase()}
        </div>
        <h2 className="mt-4 text-2xl font-semibold">{student.name}</h2>
        <p className="mt-1 text-sm text-cornflower">{student.class_name}</p>
      </div>

      <div className="animate-fade-up mt-3 flex items-start gap-3 rounded-2xl bg-ink-soft p-4 text-sm text-mute" style={{ animationDelay: '160ms' }}>
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-cornflower" />
        <p>Your code works like a password. Do not share it, and ask your teacher for a new one if you lose it.</p>
      </div>

      <button
        onClick={logout}
        style={{ animationDelay: '240ms' }}
        className="animate-fade-up mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink-soft p-4 font-medium transition hover:bg-ink-raised hover:text-red-300 active:scale-[0.98]"
      >
        <LogOut size={18} /> Log out
      </button>
    </StudentShell>
  )
}