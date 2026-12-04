/** Formatted JSON with the keys picked out. */
export function JsonView({ value }: { value: unknown }) {
  const parts = JSON.stringify(value, null, 2).split(/("(?:\\.|[^"\\])*"(?=:))/)
  return (
    <pre className="max-h-72 overflow-auto rounded-md bg-ink p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere">
      {parts.map((part, i) => (i % 2 ? <span key={i} className="text-data">{part}</span> : part))}
    </pre>
  )
}
