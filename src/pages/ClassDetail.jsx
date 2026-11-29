import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Papa from 'papaparse'
import {
  ArrowLeft, Upload, Download, UserPlus, Copy, Check,
  RefreshCw, Trash2, Loader2, Users,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function makeCodes(count, taken) {
  const used = new Set(taken)
  const out = []
  while (out.length < count) {
    const c = String(Math.floor(1000 + Math.random() * 9000))
    if (!used.has(c)) {
      used.add(c)
      out.push(c)
    }
  }
  return out
}

function downloadCsv(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function ClassDetail() {
  const { id } = useParams()
  const fileRef = useRef(null)
  const [cls, setCls] = useState(null)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [copied, setCopied] = useState(null)

  async function load() {
    const [c, s] = await Promise.all([
      supabase.from('classes').select('id, name').eq('id', id).single(),
      supabase.from('students').select('id, name, code').eq('class_id', id).order('name'),
    ])
    if (c.error || s.error) setError((c.error || s.error).message)
    else {
      setCls(c.data)
      setStudents(s.data)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  async function addStudents(names) {
    setError('')
    setInfo('')
    const seen = new Set(students.map((s) => s.name.toLowerCase()))
    const fresh = []
    for (const raw of names) {
      const n = raw.trim()
      const k = n.toLowerCase()
      if (n && !seen.has(k)) {
        seen.add(k)
        fresh.push(n)
      }
    }
    if (!fresh.length) {
      setInfo('No new names to add.')
      return
    }
    setBusy(true)
    const codes = makeCodes(fresh.length, students.map((s) => s.code))
    const rows = fresh.map((name, i) => ({ class_id: id, name, code: codes[i] }))
    const { error } = await supabase.from('students').insert(rows)
    if (error) setError(error.message)
    else {
      setInfo(`${fresh.length} student${fresh.length > 1 ? 's' : ''} added.`)
      await load()
    }
    setBusy(false)
  }

  function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    Papa.parse(file, {
      skipEmptyLines: true,
      complete: (r) => {
        let names = r.data.map((row) => String(row[0] ?? '').trim()).filter(Boolean)
        if (names.length && /^(names?|students?|full ?name)$/i.test(names[0])) names = names.slice(1)
        addStudents(names)
      },
      error: (err) => setError(err.message),
    })
    e.target.value = ''
  }

  async function addOne(e) {
    e.preventDefault()
    if (!newName.trim()) return
    await addStudents([newName])
    setNewName('')
  }

  async function resetCode(student) {
    const [code] = makeCodes(1, students.map((s) => s.code))
    const { error } = await supabase.from('students').update({ code }).eq('id', student.id)
    if (error) setError(error.message)
    else await load()
  }

  async function remove(student) {
    if (!window.confirm(`Remove ${student.name} from this class?`)) return
    const { error } = await supabase.from('students').delete().eq('id', student.id)
    if (error) setError(error.message)
    else await load()
  }

  async function copy(student) {
    try {
      await navigator.clipboard.writeText(student.code)
      setCopied(student.id)
      setTimeout(() => setCopied(null), 1500)
    } catch {}
  }

  function exportCodes() {
    const csv = Papa.unparse(students.map((s) => ({ Name: s.name, Code: s.code })))
    downloadCsv(`${cls?.name ?? 'class'}-student-codes.csv`, csv)
  }

  if (loading) {
    return (
      <div className="mt-20 flex justify-center text-cornflower">
        <Loader2 className="animate-spin" size={28} />
      </div>
    )
  }

  if (!cls) {
    return (
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="text-cornflower-dark hover:underline">Back to classes</Link>
        <p className="mt-4 text-ink/70">{error || 'Class not found.'}</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/"
        className="animate-fade-up inline-flex items-center gap-2 text-sm font-medium text-ink/60 transition hover:text-ink"
      >
        <ArrowLeft size={16} /> All classes
      </Link>

      <div className="animate-fade-up mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-bold text-ink">{cls.name}</h1>
          <p className="mt-2 flex items-center gap-2 text-ink/60">
            <Users size={16} /> {students.length} students
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 font-semibold text-paper transition hover:-translate-y-0.5 hover:bg-ink-soft disabled:opacity-70"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
            Upload class list
          </button>
          <button
            onClick={exportCodes}
            disabled={!students.length}
            className="flex items-center gap-2 rounded-xl border border-ink/20 bg-white px-4 py-3 font-semibold text-ink transition hover:-translate-y-0.5 hover:border-cornflower disabled:opacity-40"
          >
            <Download size={18} /> Download codes
          </button>
        </div>
      </div>

      <p className="animate-fade-up mt-4 rounded-xl bg-cornflower-light/60 p-3 text-sm text-ink/70">
        Your CSV needs one student name per row in the first column. A header row such as "Name" is fine.
        Each student gets a 4-digit code automatically.
      </p>

      <form onSubmit={addOne} className="animate-fade-up mt-4 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add one student by name"
          className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-cornflower focus:ring-4 focus:ring-cornflower/20"
        />
        <button
          disabled={busy}
          className="flex items-center gap-2 rounded-xl bg-cornflower px-4 py-3 font-semibold text-ink transition hover:-translate-y-0.5 hover:bg-cornflower-dark disabled:opacity-70"
        >
          <UserPlus size={18} /> <span className="hidden sm:inline">Add</span>
        </button>
      </form>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {info && <p className="mt-4 rounded-xl bg-cornflower-light p-3 text-sm text-ink">{info}</p>}

      {students.length === 0 ? (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/15 bg-white/60 p-10 text-center text-ink/60">
          No students yet. Upload your class list or add one above.
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {students.map((s, i) => (
            <li
              key={s.id}
              style={{ animationDelay: `${Math.min(i, 15) * 30}ms` }}
              className="animate-fade-up flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-3 transition hover:border-cornflower/60 hover:shadow-md hover:shadow-cornflower/10"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-cornflower">
                {s.name.charAt(0).toUpperCase()}
              </div>
              <p className="min-w-0 flex-1 truncate font-medium text-ink">{s.name}</p>
              <button
                onClick={() => copy(s)}
                title="Copy code"
                className="flex items-center gap-2 rounded-lg bg-paper-dark px-3 py-1.5 font-mono text-sm font-semibold tracking-widest text-ink transition hover:bg-cornflower-light"
              >
                {s.code}
                {copied === s.id ? <Check size={14} className="text-cornflower-dark" /> : <Copy size={14} className="text-ink/40" />}
              </button>
              <button
                onClick={() => resetCode(s)}
                title="Reset code"
                className="rounded-lg p-2 text-ink/50 transition hover:bg-paper-dark hover:text-ink"
              >
                <RefreshCw size={16} />
              </button>
              <button
                onClick={() => remove(s)}
                title="Remove student"
                className="rounded-lg p-2 text-ink/50 transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}