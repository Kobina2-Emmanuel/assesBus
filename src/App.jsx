import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Layout from './components/layout'
import Splash from './components/Splash'
import Login from './pages/Login'
import Classes from './pages/Classes'
import ClassDetail from './pages/ClassDetail'
import Tests from './pages/Tests'
import TestEditor from './pages/TestEditor'
import TestPrint from './pages/TestPrint'
import Marking from './pages/Marking'
import Results from './pages/Results'
import Profile from './pages/Profile'
import StudentLogin from './pages/StudentLogin'
import StudentHome from './pages/StudentHome'
import StudentScores from './pages/StudentScores'
import StudentMe from './pages/StudentMe'
import StudentTest from './pages/StudentTest'

export default function App() {
  const [session, setSession] = useState(undefined)
  const [splash, setSplash] = useState(() => {
    try {
      return !sessionStorage.getItem('splash-seen')
    } catch {
      return true
    }
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  function endSplash() {
    try { sessionStorage.setItem('splash-seen', '1') } catch {}
    setSplash(false)
  }

  // Teacher pages need a login, student pages use name and code
  const teacher = (page) => (session ? page : <Login />)

  return (
    <>
      {session !== undefined && (
        <BrowserRouter>
          <Routes>
            <Route path="/student" element={<StudentLogin />} />
            <Route path="/student/tests" element={<StudentHome />} />
            <Route path="/student/scores" element={<StudentScores />} />
            <Route path="/student/me" element={<StudentMe />} />
            <Route path="/student/tests/:id" element={<StudentTest />} />

            <Route path="/tests/:id/print" element={teacher(<TestPrint />)} />

            <Route element={teacher(<Layout />)}>
              <Route path="/" element={<Classes />} />
              <Route path="/classes/:id" element={<ClassDetail />} />
              <Route path="/tests" element={<Tests />} />
              <Route path="/tests/:id" element={<TestEditor />} />
              <Route path="/marking" element={<Marking />} />
              <Route path="/results" element={<Results />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Routes>
        </BrowserRouter>
      )}
      {splash && <Splash onDone={endSplash} />}
    </>
  )
}