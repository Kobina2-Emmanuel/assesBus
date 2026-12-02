import StudentNav from './StudentNav'
import useDarkBody from '../lib/useDarkBody'

export default function StudentShell({ children, hideNav = false }) {
  useDarkBody()
  return (
    <div className="min-h-screen bg-ink text-white">
      <main className="mx-auto max-w-lg px-5 pb-32 pt-6">{children}</main>
      {!hideNav && <StudentNav />}
    </div>
  )
}