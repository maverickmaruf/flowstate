import { z } from './engine/zod'
import { stepSchema, workflowSchema, type Workflow } from './engine/types'
import { sortSteps } from './engine/validation'
import { createWorkflow } from './templates'

const MAX_FILE_LENGTH = 100 * 1024

/** Ids, order and timestamps are left out: they are created fresh on import. */
const fileSchema = workflowSchema
  .omit({ id: true, createdAt: true, updatedAt: true })
  .extend({ steps: z.array(stepSchema.omit({ id: true, order: true })) })

export function exportWorkflow(workflow: Workflow): string {
  return JSON.stringify(fileSchema.parse({ ...workflow, steps: sortSteps(workflow.steps) }), null, 2)
}

/** ["steps", 0, "key"] -> "Step 1, key" */
function describePath(path: PropertyKey[]): string {
  const [first, index, ...rest] = path
  if (first !== 'steps' || typeof index !== 'number') return path.join('.') || 'File'
  return [`Step ${index + 1}`, ...rest.map(String)].join(', ')
}

export function importWorkflow(text: string): { ok: true; workflow: Workflow } | { ok: false; errors: string[] } {
  if (text.length > MAX_FILE_LENGTH) return { ok: false, errors: ['This file is too large. The limit is 100 KB.'] }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['This file is not valid JSON.'] }
  }
  const parsed = fileSchema.safeParse(data)
  if (parsed.success) return { ok: true, workflow: createWorkflow(parsed.data) }
  return { ok: false, errors: parsed.error.issues.map((issue) => `${describePath(issue.path)}: ${issue.message}`) }
}
