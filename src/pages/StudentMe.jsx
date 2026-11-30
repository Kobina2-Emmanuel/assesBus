import { useNavigate } from 'react-router-dom'
import { LogOut, ShieldCheck } from 'lucide-react'
import StudentShell from '../components/StudentShell'
import { getStudent, clearStudent } from '../lib/student'

export default function StudentMe() {
  const navigate = useNavigate()
  const student = getStudent()

  if (!student) {
    navigate('/student', { replace: true })
    return null
  }

  function logout() {
    clearStudent()
    navigate('/student')
  }

  return (
    <StudentShell>
      <div className="animate-fade-up overflow-hidden rounded-3xl border border-ink/10 bg-white text-center shadow-sm">
        <div
          className="h-28 bg-ink"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgb(100 149 237 / 0.45), transparent 55%), radial-gradient(circle at 85% 90%, rgb(100 149 237 / 0.3), transparent 55%)',
          }}
        />
        <div className="-mt-12 px-6 pb-6">
          <div className="animate-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-ink text-4xl font-bold text-cornflower ring-4 ring-white">
            {student.name.charAt(0).toUpperCase()}
          </div>
          <h1 className="mt-3 text-2xl font-bold text-ink">{student.name}</h1>
          <p className="text-ink/60">{student.class_name}</p>
        </div>
      </div>

      <div className="animate-fade-up mt-4 flex items-start gap-3 rounded-2xl bg-cornflower-light/60 p-4 text-sm text-ink/80" style={{ animationDelay: '80ms' }}>
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-cornflower-dark" />
        <p>Your code works like a password. Do not share it with anyone, and ask your teacher for a new one if you lose it.</p>
      </div>

      <button
        onClick={logout}
        style={{ animationDelay: '140ms' }}
        className="animate-fade-up mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-ink/15 bg-white px-5 py-4 font-semibold text-ink transition hover:border-red-300 hover:text-red-600 active:scale-[0.98]"
      >
        <LogOut size={18} /> Log out
      </button>
    </StudentShell>
  )
}