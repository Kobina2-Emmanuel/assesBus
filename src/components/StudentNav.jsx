import { NavLink } from 'react-router-dom'
import { Home, BarChart3, User } from 'lucide-react'

const tabs = [
  { to: '/student/tests', label: 'Home', icon: Home },
  { to: '/student/scores', label: 'Scores', icon: BarChart3 },
  { to: '/student/me', label: 'Me', icon: User },
]

export default function StudentNav() {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 px-4">
      <div className="mx-auto mb-3 flex max-w-md items-center gap-1 rounded-3xl border border-white/10 bg-ink/95 p-1.5 shadow-2xl shadow-ink/30 backdrop-blur-xl">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-all duration-300 active:scale-95 ${
                isActive
                  ? 'bg-cornflower text-ink shadow-lg shadow-cornflower/30'
                  : 'text-paper/60 hover:text-paper'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={22}
                  className={`transition-transform duration-300 ${isActive ? '-translate-y-0.5 scale-110' : ''}`}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}