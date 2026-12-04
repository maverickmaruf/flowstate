import { closestMatch } from './closest'
import type { Data, RunContext, StepError } from './types'

const VARIABLE = /\{\{([^{}]*)\}\}/g

export class UnresolvedVariableError extends Error {
  readonly detail: StepError

  constructor(detail: StepError) {
    super(detail.message)
    this.detail = detail
  }
}

/** Accepts "trigger.title" or "{{ trigger.title }}" and returns the bare path. */
export function toPath(text: string): string {
  return text.replace(/^\s*\{\{|\}\}\s*$/g, '').trim()
}

/** Every variable path used in a template, in order. */
export function findReferences(template: string): string[] {
  return [...template.matchAll(VARIABLE)].map((match) => match[1].trim())
}

/** True if a "{{" is never closed, which would otherwise be printed as plain text. */
export function hasUnclosedVariable(template: string): boolean {
  return template.replace(VARIABLE, '').includes('{{')
}

export function stringify(value: unknown): string {
  if (value === null || value === undefined) return ''
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/** Plain own-property lookup. Nothing is evaluated, and inherited properties are unreachable. */
export function lookup(path: string, context: RunContext): unknown {
  const segments = path.split('.')
  let current: unknown = context

  segments.forEach((segment, i) => {
    if (typeof current === 'object' && current !== null && Object.hasOwn(current, segment)) {
      current = (current as Data)[segment]
      return
    }
    const availableKeys = typeof current === 'object' && current !== null ? Object.keys(current) : []
    const match = closestMatch(segment, availableKeys)
    const suggestion = match && [...segments.slice(0, i), match, ...segments.slice(i + 1)].join('.')
    const parent = segments.slice(0, i).join('.') || 'the run'
    const message = [
      `{{${path}}} was not found.`,
      segments[0] === 'steps' && i === 1
        ? `Step "${segment}" has no output in this run, probably because it was skipped.`
        : `Available in ${parent}: ${availableKeys.join(', ') || 'nothing'}.`,
      suggestion && `Did you mean {{${suggestion}}}?`,
    ]
    throw new UnresolvedVariableError({
      message: message.filter(Boolean).join(' '),
      path,
      availableKeys,
      suggestion,
    })
  })
  return current
}

/** Single pass, so "{{...}}" inside user data is never expanded again. */
export function resolveTemplate(template: string, context: RunContext): string {
  return template.replace(VARIABLE, (_, path: string) => stringify(lookup(path.trim(), context)))
}

/** Fills in the variables in every text field of a step's config. */
export function resolveConfig(config: Data, context: RunContext): Data {
  return Object.fromEntries(
    Object.entries(config).map(([field, value]) => [
      field,
      typeof value === 'string' ? resolveTemplate(value, context) : value,
    ]),
  )
}
