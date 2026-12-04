/** Template text with its variables shown as chips instead of {{braces}}. */
export function TemplateText({ text }: { text: string }) {
  return text.split(/\{\{([^{}]*)\}\}/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="rounded bg-data/12 px-1 py-px font-mono text-xs text-data">
        {part.trim()}
      </span>
    ) : (
      part
    ),
  )
}
