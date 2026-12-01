export default function RegisterStrip({ tests, max = 12 }) {
  const shown = tests.slice(0, max)
  const extra = tests.length - shown.length
  const next = shown.findIndex((t) => !t.submitted)
  const done = tests.filter((t) => t.submitted).length

  if (tests.length === 0) return null

  return (
    <div className="animate-fade-up mt-6" style={{ animationDelay: '180ms' }}>
      <div className="flex flex-wrap items-center gap-2">
        {shown.map((t, i) => (
          <span
            key={t.id}
            title={t.title}
            className={`relative flex h-8 w-8 items-center justify-center border-2 border-ink ${
              i === next ? 'animate-pulse-soft' : ''
            }`}
          >
            {t.submitted && (
              <>
                <span className="box-fill absolute inset-0 bg-cornflower" style={{ animationDelay: `${0.9 + i * 0.12}s` }} />
                <svg viewBox="0 0 24 24" className="relative h-5 w-5">
                  <path
                    className="tick-draw"
                    pathLength="1"
                    d="M5 12.5l4.5 4.5L19 7"
                    fill="none"
                    stroke="#050505"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDelay: `${1.0 + i * 0.12}s` }}
                  />
                </svg>
              </>
            )}
          </span>
        ))}
        {extra > 0 && <span className="font-mono text-xs font-bold text-ink/60">+{extra}</span>}
      </div>
      <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-ink/60">
        {done} of {tests.length} done
      </p>
    </div>
  )
}