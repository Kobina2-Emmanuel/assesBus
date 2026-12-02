import { useEffect, useState } from 'react'

export default function ProgressRing({ percent = 0, size = 64, stroke = 7, children }) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setShown(percent), 120)
    return () => clearTimeout(t)
  }, [percent])

  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (Math.min(Math.max(shown, 0), 100) / 100) * c

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="currentColor" strokeWidth={stroke}
          className="text-white/15"
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="currentColor" strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          className="text-cornflower transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-white">
        {children}
      </div>
    </div>
  )
}