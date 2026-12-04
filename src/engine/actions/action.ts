import { z } from '../zod'
import type { Data, RunContext } from '../types'

export interface ActionResult {
  output: Data
  /** Where to go next. Omitted means the following step. */
  next?: { type: 'stop' } | { type: 'skip_to'; stepKey: string }
}

export interface Action<Config extends object = object> {
  label: string
  schema: z.ZodType<Config>
  /** Pure: receives config with variables already filled in, returns its output. */
  run(config: Config, env: { context: RunContext; now: Date }): ActionResult
}

export function defineAction<Config extends object>(action: Action<Config>): Action<Config> {
  return action
}

/** Text the user must fill in. Keeps surrounding spaces, rejects blank. */
export function requiredText(label: string) {
  const message = `${label} is required`
  return z
    .string({ error: ({ input }) => (input === undefined ? message : `${label} must be text`) })
    .refine((text) => text.trim() !== '', message)
}

/** A required field can still end up blank once its variables are filled in. */
export function assertNotBlank(value: string, label: string): void {
  if (value.trim() === '') throw new Error(`${label} is empty after filling in its variables.`)
}
