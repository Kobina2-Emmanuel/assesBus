export default function Ticker({ items }) {
  const line = items.join('  /  ') + '  /  '
  return (
    <div className="overflow-hidden bg-ink py-2 text-cornflower">
      <div className="animate-marquee flex w-max whitespace-nowrap font-mono text-[11px] font-bold uppercase tracking-[0.25em]">
        {[0, 1].map((i) => (
          <span key={i} className="px-2">
            {line}
          </span>
        ))}
      </div>
    </div>
  )
}