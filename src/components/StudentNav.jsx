import { NavLink } from 'react-router-dom'
import { Home, BarChart3, User } from 'lucide-react'

const tabs = [
  { to: '/student/tests', label: 'Home', icon: Home },
  { to: '/student/scores', label: 'Scores', icon: BarChart3 },
  { to: '/student/me', label: 'Me', icon: User },
]

export default function StudentNav() {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 px-5">
      <div className="mx-auto mb-4 flex max-w-sm items-center justify-between rounded-full bg-ink-raised p-1.5 shadow-2xl shadow-black/60 ring-1 ring-white/10">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={label}
            className={({ isActive }) =>
              `flex h-11 items-center justify-center rounded-full transition-all duration-300 active:scale-95 ${
                isActive ? 'gap-2 bg-white px-5 text-ink' : 'w-12 gap-0 text-mute hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} />
                <span
                  className={`overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-300 ${
                    isActive ? 'max-w-20 opacity-100' : 'max-w-0 opacity-0'
                  }`}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}