import { ACTION_TYPES, workflowSchema, type ActionType, type Data, type Run, type Workflow } from './engine/types'
import { z } from './engine/zod'

/** Something a run produced: a task, a notification or a simulated webhook. */
export interface OutboxItem {
  id: string
  /** Missing on items saved by older versions. */
  runId?: string
  ts: string
  workflowName: string
  actionType: ActionType
  data: Data
  done: boolean
}

const data = z.record(z.string(), z.unknown())
const actionType = z.enum(ACTION_TYPES)

/** Only what the app needs to show an old run safely. */
const runSchema = z.object({
  id: z.string(),
  workflowId: z.string(),
  input: data,
  status: z.enum(['success', 'stopped', 'failed']),
  startedAt: z.string(),
  stepResults: z.array(
    z.object({
      stepId: z.string(),
      stepKey: z.string(),
      actionType,
      status: z.enum(['success', 'failed', 'skipped', 'not_run']),
      input: z.object({ trigger: data, steps: z.record(z.string(), data) }).nullable(),
      output: data.nullable(),
      error: z.object({ message: z.string() }).optional(),
      durationMs: z.number(),
    }),
  ),
  logs: z.array(z.object({ ts: z.string(), message: z.string() })),
})

const outboxSchema = z.object({ id: z.string(), ts: z.string(), workflowName: z.string(), actionType, data })

function keepValid<T>(items: unknown, schema: z.ZodType): T[] {
  return Array.isArray(items) ? (items.filter((item) => schema.safeParse(item).success) as T[]) : []
}

/** Reads saved data one item at a time, so a single damaged item never costs the user the rest. */
export function readSaved(saved: unknown, openId: string | null) {
  const { workflows: list, runs, outbox, selectedId } = (saved ?? {}) as Record<string, unknown>
  if (!Array.isArray(list)) return null
  const workflows = keepValid<Workflow>(list, workflowSchema)
  const selected = [openId, selectedId].map((id) => workflows.find((workflow) => workflow.id === id)).find(Boolean)
  return {
    workflows,
    runs: keepValid<Run>(runs, runSchema),
    outbox: keepValid<OutboxItem>(outbox, outboxSchema),
    selectedId: (selected ?? workflows[0])?.id ?? null,
  }
}
