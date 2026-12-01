import { useEffect, useState } from 'react'
import StudentNav from './StudentNav'

function ScrollProgress() {
  const [p, setP] = useState(0)

  useEffect(() => {
    const update = () => {
      const el = document.documentElement
      const max = el.scrollHeight - el.clientHeight
      setP(max > 0 ? el.scrollTop / max : 0)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-cornflower"
      style={{ transform: `scaleX(${p})` }}
    />
  )
}

export default function StudentShell({ children, hideNav = false, banner = null }) {
  return (
    <div className="graph-bg min-h-screen">
      <ScrollProgress />
      {banner}
      <main className="mx-auto max-w-2xl px-5 pb-32 pt-6">{children}</main>
      {!hideNav && <StudentNav />}
    </div>
  )
}