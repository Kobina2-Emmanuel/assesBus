import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  GraduationCap, School, FileText, BarChart3, LogOut,
  Menu, X, ChevronsLeft, ChevronsRight, ClipboardCheck
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const links = [
  { to: '/', label: 'Classes', icon: School },
  { to: '/tests', label: 'Tests', icon: FileText },
  { to: '/results', label: 'Results', icon: BarChart3 },
  { to: '/marking', label: 'Marking', icon: ClipboardCheck },
]

function startCollapsed() {
  try {
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved !== null) return saved === 'true'
  } catch {}
  return window.innerWidth < 1024
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(startCollapsed)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const { pathname } = useLocation()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? '')
      setName(data.user?.user_metadata?.full_name ?? '')
    })
  }, [])

  useEffect(() => setOpen(false), [pathname])

  function toggle() {
    const next = !collapsed
    setCollapsed(next)
    try { localStorage.setItem('sidebar-collapsed', String(next)) } catch {}
  }

  const label = `whitespace-nowrap transition-all duration-300 ${
    collapsed ? 'md:max-w-0 md:opacity-0' : 'md:max-w-40 md:opacity-100'
  }`
  const initial = (name || email || '?').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-paper md:flex">
      {/* Phone top bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between bg-ink p-3 text-paper md:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-1 hover:bg-white/10">
          <Menu size={24} />
        </button>
        <span className="flex items-center gap-2 font-semibold">
          <GraduationCap size={20} className="text-cornflower" /> Assessment
        </span>
        <span className="w-8" />
      </header>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/60 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-40 flex w-72 flex-col bg-gradient-to-b from-ink to-ink-soft p-3 text-paper
        transition-[width,transform] duration-300 ease-out
        md:sticky md:bottom-auto md:z-20 md:h-screen md:translate-x-0 md:self-start
        ${collapsed ? 'md:w-[76px]' : 'md:w-64'}
        ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Floating collapse toggle on the sidebar edge */}
        <button
          onClick={toggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-9 hidden h-6 w-6 items-center justify-center rounded-full bg-cornflower text-ink shadow-lg shadow-cornflower/40 ring-2 ring-paper transition hover:scale-110 md:flex"
        >
          {collapsed ? <ChevronsRight size={14} /> : <ChevronsLeft size={14} />}
        </button>

        {/* Brand */}
        <div className="mb-8 flex items-center gap-3 px-2 pt-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cornflower text-ink shadow-lg shadow-cornflower/30">
            <GraduationCap size={22} />
          </div>
          <div className={`overflow-hidden ${label}`}>
            <p className="font-bold leading-tight">Assessment</p>
            <p className="text-xs text-paper/50">Teacher space</p>
          </div>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="ml-auto rounded-lg p-1 hover:bg-white/10 md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <p className={`mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-paper/40 ${label}`}>
          Menu
        </p>

        <nav className="flex-1 space-y-1">
          {links.map(({ to, label: text, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-3 transition-all duration-200 ${
                  isActive
                    ? 'bg-cornflower font-semibold text-ink shadow-[0_0_28px_-6px] shadow-cornflower'
                    : 'text-paper/70 hover:bg-white/5 hover:text-paper'
                }`
              }
            >
              <Icon size={20} className="shrink-0 transition-transform group-hover:scale-110" />
              <span className={`overflow-hidden ${label}`}>{text}</span>
              {collapsed && (
                <span className="pointer-events-none absolute left-full ml-4 hidden whitespace-nowrap rounded-md bg-paper px-2.5 py-1 text-xs font-medium text-ink opacity-0 shadow-xl ring-1 ring-ink/10 transition-opacity group-hover:opacity-100 md:block">
                  {text}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Profile and logout */}
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper font-bold text-ink">
              {initial}
            </div>
            <div className={`min-w-0 overflow-hidden ${label}`}>
              <p className="truncate text-sm font-semibold">{name || 'Teacher'}</p>
              <p className="truncate text-xs text-paper/50">{email}</p>
            </div>
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="group relative mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-paper/70 transition hover:bg-white/5 hover:text-paper"
          >
            <LogOut size={20} className="shrink-0" />
            <span className={`overflow-hidden ${label}`}>Log out</span>
            {collapsed && (
              <span className="pointer-events-none absolute left-full ml-4 hidden whitespace-nowrap rounded-md bg-paper px-2.5 py-1 text-xs font-medium text-ink opacity-0 shadow-xl ring-1 ring-ink/10 transition-opacity group-hover:opacity-100 md:block">
                Log out
              </span>
            )}
          </button>
        </div>
      </aside>

      <main className="paper-dots min-w-0 flex-1 p-4 sm:p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  )
}