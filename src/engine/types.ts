import { z } from './zod'

export const ACTION_TYPES = ['format_text', 'condition', 'create_task', 'notify', 'webhook_sim'] as const
export type ActionType = (typeof ACTION_TYPES)[number]

export const stepSchema = z.object({
  id: z.string(),
  /** Short unique name other steps use to read this step's output: {{steps.<key>.field}} */
  key: z.string(),
  order: z.number(),
  actionType: z.enum(ACTION_TYPES),
  /** Unchecked here so half-finished drafts can be saved; each action's schema checks it before a run. */
  config: z.record(
    z.string(),
    z.unknown().refine((value) => typeof value !== 'object' || value === null, 'Must be text or a number'),
  ),
})
export type Step = z.infer<typeof stepSchema>

export const workflowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  triggerType: z.enum(['manual', 'sample_record']),
  /** Raw JSON text of the trigger payload, exactly as the user typed it. */
  triggerInput: z.string(),
  enabled: z.boolean(),
  steps: z.array(stepSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type Workflow = z.infer<typeof workflowSchema>

export type Data = Record<string, unknown>

/** Everything a step can read: the trigger payload and the output of earlier steps. */
export interface RunContext {
  trigger: Data
  steps: Record<string, Data>
}

export type StepStatus = 'pending' | 'running' | 'success' | 'failed' | 'skipped' | 'not_run'

export interface StepError {
  message: string
  /** Set when a variable could not be resolved. */
  path?: string
  availableKeys?: string[]
  /** Full corrected path, e.g. "steps.format.title". */
  suggestion?: string
}

export interface StepResult {
  stepId: string
  /** Copied from the step so old runs stay readable after the workflow is edited. */
  stepKey: string
  actionType: ActionType
  status: StepStatus
  /** Snapshot of the context the step received. */
  input: RunContext | null
  /** Paths of the variables used in the step's config. */
  reads?: string[]
  /** The step's config after variables were filled in. */
  resolvedConfig: Data | null
  output: Data | null
  error?: StepError
  durationMs: number
}

export interface LogEntry {
  ts: string
  level: 'info' | 'success' | 'warn' | 'error'
  stepId?: string
  message: string
}

export interface Run {
  id: string
  workflowId: string
  input: Data
  /** "stopped" means a condition ended the run early. That is not a failure. */
  status: 'running' | 'success' | 'stopped' | 'failed'
  startedAt: string
  finishedAt: string | null
  stepResults: StepResult[]
  logs: LogEntry[]
}

export interface ValidationIssue {
  stepId?: string
  field?: string
  message: string
}
