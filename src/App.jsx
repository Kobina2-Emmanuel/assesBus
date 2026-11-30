import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Layout from './components/Layout'
import Login from './pages/Login'
import Classes from './pages/Classes'
import ClassDetail from './pages/ClassDetail'
import Tests from './pages/Tests'
import TestEditor from './pages/TestEditor'
import TestPrint from './pages/TestPrint'
import Results from './pages/Results'
import StudentLogin from './pages/StudentLogin'
import StudentHome from './pages/StudentHome'
import StudentTest from './pages/StudentTest'
import Marking from './pages/Marking'
import StudentScores from './pages/StudentScores'
import StudentMe from './pages/StudentMe'

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return null

  // Teacher pages need a login, student pages use name and code
  const teacher = (page) => (session ? page : <Login />)

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/student" element={<StudentLogin />} />
        <Route path="/student/tests" element={<StudentHome />} />
        <Route path="/student/tests/:id" element={<StudentTest />} />
      <Route path="/student/scores" element={<StudentScores />} />
<Route path="/student/me" element={<StudentMe />} />
       

        <Route path="/tests/:id/print" element={teacher(<TestPrint />)} />

        <Route element={teacher(<Layout />)}>
          <Route path="/" element={<Classes />} />
          <Route path="/classes/:id" element={<ClassDetail />} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/tests/:id" element={<TestEditor />} />
          <Route path="/results" element={<Results />} />
          <Route path="/marking" element={<Marking />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}