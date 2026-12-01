import { useEffect, useRef, useState } from 'react'
import { APP_NAME } from '../lib/brand'

export default function Splash({ onDone }) {
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t1 = setTimeout(() => setLeaving(true), reduce ? 400 : 3000)
    const t2 = setTimeout(() => doneRef.current?.(), reduce ? 500 : 3800)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-ink text-white ${
        leaving ? 'splash-leave' : ''
      }`}
    >
      <div className="splash-grid absolute inset-0" />
      <div className="splash-scan absolute inset-x-0 top-0 h-1/3" />

      <div className="relative flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="splash-ring absolute rounded-full border border-cornflower"
            style={{ width: 120, height: 120, animationDelay: `${0.5 + i * 0.55}s` }}
          />
        ))}
        <svg width="112" height="112" viewBox="0 0 40 40" className="splash-logo relative">
          <circle cx="20" cy="20" r="20" fill="#54BCFF" />
          <path
            className="splash-tick"
            pathLength="1"
            d="M11 21l6 6 12-14"
            fill="none"
            stroke="#050505"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <h1 className="relative mt-8 flex text-5xl font-bold tracking-tight">
        {APP_NAME.split('').map((ch, i) => (
          <span key={i} className="inline-block overflow-hidden pb-1 leading-tight">
            <span className="splash-letter inline-block" style={{ animationDelay: `${1.05 + i * 0.07}s` }}>
              {ch}
            </span>
          </span>
        ))}
      </h1>

      <p className="splash-tag relative mt-3 text-sm uppercase tracking-[0.35em] text-white/50">
        Assess. Mark. Grow.
      </p>

      <div className="relative mt-10 h-0.5 w-40 overflow-hidden rounded-full bg-white/15">
        <div className="splash-bar h-full bg-cornflower" />
      </div>
    </div>
  )
}