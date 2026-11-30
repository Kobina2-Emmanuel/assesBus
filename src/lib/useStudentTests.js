import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getStudent, clearStudent, studentRpc } from './student'

export default function useStudentTests() {
  const navigate = useNavigate()
  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!getStudent()) {
      navigate('/student', { replace: true })
      return
    }
    studentRpc('student_tests')
      .then(setTests)
      .catch((err) => {
        if (err.message.includes('Invalid login')) {
          clearStudent()
          navigate('/student', { replace: true })
        } else setError(err.message)
      })
      .finally(() => setLoading(false))
  }, [navigate])

  return { tests, loading, error }
}