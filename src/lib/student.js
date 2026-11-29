import { supabase } from './supabase'

const KEY = 'student-session'

export function getStudent() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function saveStudent(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {}
}

export function clearStudent() {
  try { localStorage.removeItem(KEY) } catch {}
}

// Calls a student function, sending the saved student id and code
export async function studentRpc(fn, args = {}) {
  const s = getStudent()
  if (!s) throw new Error('Please log in')
  const { data, error } = await supabase.rpc(fn, { p_student: s.id, p_code: s.code, ...args })
  if (error) throw new Error(error.message)
  return data
}