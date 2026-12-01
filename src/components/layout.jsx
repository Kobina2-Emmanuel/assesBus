import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  School, FileText, ClipboardCheck, BarChart3, User, LogOut,
  Menu, X, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import Logo from './Logo'
import { APP_NAME } from '../lib/brand'

const links = [
  { to: '/', label: 'Classes', icon: School },
  { to: '/tests', label: 'Tests', icon: FileText },
  { to: '/marking', label: 'Marking', icon: ClipboardCheck },
  { to: '/results', label: 'Results', icon: BarChart3 },
]

function startCollapsed() {
  try {
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved !== null) return saved === 'true'
  } catch {}
  return window.innerWidth < 1024
}

function Tooltip({ children }) {
  return (
    <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-xs font-medium text-ink opacity-0 shadow-lg transition-opacity group-hover:opacity-100 md:block">
      {children}
    </span>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(startCollapsed)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])

  function toggle() {
    const next = !collapsed
    setCollapsed(next)
    try { localStorage.setItem('sidebar-collapsed', String(next)) } catch {}
  }

  const label = `overflow-hidden whitespace-nowrap transition-all duration-300 ${
    collapsed ? 'md:max-w-0 md:opacity-0' : 'md:max-w-40 md:opacity-100'
  }`

  const itemBase = 'group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors'
  const idle = 'text-white/75 hover:bg-white/10 hover:text-white'

  return (
    <div className="min-h-screen bg-paper md:flex">
      {/* Phone top bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between bg-ink p-3 text-white md:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-1 hover:bg-white/10">
          <Menu size={24} />
        </button>
        <span className="flex items-center gap-2 font-semibold">
          <Logo size={26} /> {APP_NAME}
        </span>
        <span className="w-8" />
      </header>

      {open && (
        <div className="fixed inset-0 z-30 bg-ink/60 md:hidden" onClick={() => setOpen(false)} />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-40 flex w-72 flex-col bg-ink p-3 text-white
        transition-[width,transform] duration-300 ease-out
        md:sticky md:bottom-auto md:z-20 md:h-screen md:translate-x-0 md:self-start
        ${collapsed ? 'md:w-[76px]' : 'md:w-64'}
        ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Logo and collapse button */}
        <div className={`mb-8 flex items-center gap-3 px-1 pt-1 ${collapsed ? 'md:flex-col md:gap-4' : ''}`}>
          <Logo size={40} className="shrink-0" />
          <p className={`min-w-0 text-lg font-semibold tracking-tight ${collapsed ? 'md:hidden' : ''}`}>
            {APP_NAME}
          </p>
          <button
            onClick={toggle}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="ml-auto hidden h-7 w-7 items-center justify-center rounded-md bg-white text-ink transition hover:bg-cornflower md:flex"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="ml-auto rounded-lg p-1 hover:bg-white/10 md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main menu */}
        <nav className="space-y-1">
          {links.map(({ to, label: text, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `${itemBase} ${isActive ? 'bg-white font-medium text-ink' : idle}`}
            >
              <Icon size={20} strokeWidth={1.75} className="shrink-0" />
              <span className={label}>{text}</span>
              {collapsed && <Tooltip>{text}</Tooltip>}
            </NavLink>
          ))}
        </nav>

        {/* Profile and logout */}
        <div className="mt-auto space-y-1 pt-3">
          <NavLink
            to="/profile"
            className={({ isActive }) => `${itemBase} ${isActive ? 'bg-white font-medium text-ink' : idle}`}
          >
            <User size={20} strokeWidth={1.75} className="shrink-0" />
            <span className={label}>Profile</span>
            {collapsed && <Tooltip>Profile</Tooltip>}
          </NavLink>

          <button onClick={() => supabase.auth.signOut({ scope: 'local' })} className={`${itemBase} ${idle}`}>
            <LogOut size={20} strokeWidth={1.75} className="shrink-0" />
            <span className={label}>Logout</span>
            {collapsed && <Tooltip>Logout</Tooltip>}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 bg-paper p-4 sm:p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  )
}