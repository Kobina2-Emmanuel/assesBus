import { useNavigate } from 'react-router-dom'
import { GraduationCap, LogOut } from 'lucide-react'
import { getStudent, clearStudent } from '../lib/student'

export default function StudentShell({ children }) {
  const navigate = useNavigate()
  const s = getStudent()

  function logout() {
    clearStudent()
    navigate('/student')
  }

  return (
    <div className="paper-dots min-h-screen">
      <header className="sticky top-0 z-10 bg-ink text-paper">
        <div className="mx-auto flex max-w-3xl items-center gap-3 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cornflower text-ink">
            <GraduationCap size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{s?.name}</p>
            <p className="truncate text-xs text-paper/60">{s?.class_name}</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-paper/80 transition hover:bg-white/10 hover:text-paper"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-4 sm:p-6">{children}</main>
    </div>
  )
}