import { findReferences, toPath } from './resolver'
import type { Step, StepError } from './types'

/** The step's config with the misspelled variable replaced, or null if there is nothing to replace. */
export function applySuggestion(step: Step, { path, suggestion }: StepError): Step['config'] | null {
  if (!path || !suggestion) return null
  let changed = false
  const config = Object.fromEntries(
    Object.entries(step.config).map(([field, value]) => {
      if (typeof value !== 'string') return [field, value]
      const isBarePath = step.actionType === 'condition' && field === 'path' && toPath(value) === path
      if (!isBarePath && !findReferences(value).includes(path)) return [field, value]
      changed = true
      const fixed = isBarePath
        ? suggestion
        : value.replace(/\{\{([^{}]*)\}\}/g, (variable, found: string) =>
            found.trim() === path ? `{{${suggestion}}}` : variable,
          )
      return [field, fixed]
    }),
  )
  return changed ? config : null
}
