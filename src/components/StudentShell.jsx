import StudentNav from './StudentNav'

export default function StudentShell({ children, hideNav = false }) {
  return (
    <div className="paper-dots min-h-screen">
      <main className="mx-auto max-w-3xl px-4 pb-32 pt-5 sm:px-6">{children}</main>
      {!hideNav && <StudentNav />}
    </div>
  )
}