import { stringify } from './resolver'
import type { Data, RunContext } from './types'

export interface FieldChange {
  field: string
  kind: 'added' | 'changed' | 'same'
  before?: unknown
  after: unknown
}

/**
 * Compares a step's output with the data it received. A field counts as changed when the
 * most recent earlier value with the same name (from a step, else the trigger) is different.
 */
export function diffOutput(input: RunContext, output: Data): FieldChange[] {
  const upstream: Data = Object.assign({}, input.trigger, ...Object.values(input.steps))
  return Object.entries(output).map(([field, after]) => {
    if (!Object.hasOwn(upstream, field)) return { field, kind: 'added', after }
    const before = upstream[field]
    return { field, kind: stringify(before) === stringify(after) ? 'same' : 'changed', before, after }
  })
}
