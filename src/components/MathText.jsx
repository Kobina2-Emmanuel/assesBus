import katex from 'katex'
import 'katex/dist/katex.min.css'

function render(tex, display) {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false })
  } catch {
    return tex
  }
}

// Bare LaTeX with no dollar signs, e.g. \frac{5}{13}\hat{i}
const looksLikeMath = (t) => !t.includes('$') && /\\[a-zA-Z]+|[\^_]\{/.test(t)

export default function MathText({ text = '', className = '' }) {
  if (looksLikeMath(text)) {
    return <span className={className} dangerouslySetInnerHTML={{ __html: render(text.trim(), false) }} />
  }

  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g)
  return (
    <span className={className}>
      {parts.map((p, i) => {
        if (p.length > 4 && p.startsWith('$$') && p.endsWith('$$')) {
          return <span key={i} dangerouslySetInnerHTML={{ __html: render(p.slice(2, -2), true) }} />
        }
        if (p.length > 2 && p.startsWith('$') && p.endsWith('$')) {
          return <span key={i} dangerouslySetInnerHTML={{ __html: render(p.slice(1, -1), false) }} />
        }
        return <span key={i} className="whitespace-pre-wrap">{p}</span>
      })}
    </span>
  )
}