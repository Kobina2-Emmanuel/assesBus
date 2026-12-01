export default function Logo({ size = 36, className = '', animate = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#54BCFF" />
      <path
        className={animate ? 'tick-draw' : ''}
        style={animate ? { animationDelay: '0.3s' } : undefined}
        pathLength="1"
        d="M11 21l6 6 12-14"
        fill="none"
        stroke="#050505"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}