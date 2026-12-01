import { NavLink, useLocation } from 'react-router-dom'
import { Home, BarChart3, User } from 'lucide-react'

const tabs = [
  { to: '/student/tests', label: 'Home', icon: Home },
  { to: '/student/scores', label: 'Scores', icon: BarChart3 },
  { to: '/student/me', label: 'Me', icon: User },
]

export default function StudentNav() {
  const { pathname } = useLocation()
  const index = Math.max(0, tabs.findIndex((t) => pathname.startsWith(t.to)))

  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-white">
      <div className="relative mx-auto flex max-w-2xl">
        {/* One bar that slides between the tabs */}
        <span
          className="pointer-events-none absolute -top-[2px] left-0 w-1/3 transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${index * 100}%)` }}
        >
          <span className="mx-6 block h-1 bg-cornflower" />
        </span>

        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2.5 transition-colors active:scale-95 ${
                isActive ? 'text-ink' : 'text-ink/45 hover:text-ink'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span key={isActive ? 'on' : 'off'} className={isActive ? 'animate-pop' : ''}>
                  <Icon size={22} strokeWidth={isActive ? 2.25 : 1.75} />
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}