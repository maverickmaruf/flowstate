import { lookup, stringify } from './resolver'
import type { StepResult } from './types'

export interface FieldChange {
  field: string
  kind: 'added' | 'changed' | 'same'
  before?: unknown
  after: unknown
}

/**
 * Compares a step's output with the values it used. A field only counts as changed if the step
 * read a value of the same name, so a task's priority is never mistaken for an edited ticket priority.
 */
export function diffOutput({ input, output, reads = [] }: StepResult): FieldChange[] {
  if (!input || !output) return []
  return Object.entries(output).map(([field, after]) => {
    const source = reads.find((path) => path.endsWith(`.${field}`))
    if (!source) return { field, kind: 'added', after }
    const before = lookup(source, input)
    return { field, kind: stringify(before) === stringify(after) ? 'same' : 'changed', before, after }
  })
}
