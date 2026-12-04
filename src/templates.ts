import { SAMPLE_RECORDS } from './engine/trigger'
import type { Step, Workflow } from './engine/types'

type Draft = Partial<Omit<Workflow, 'steps'>> & { steps?: Omit<Step, 'id' | 'order'>[] }

/** Fills in ids, order and timestamps. */
export function createWorkflow({ steps = [], ...draft }: Draft = {}): Workflow {
  const now = new Date().toISOString()
  return {
    name: 'Untitled workflow',
    description: '',
    triggerType: 'manual',
    triggerInput: JSON.stringify({ title: 'My first record' }, null, 2),
    enabled: true,
    ...draft,
    id: crypto.randomUUID(),
    steps: steps.map((step, order) => ({ ...step, id: crypto.randomUUID(), order })),
    createdAt: now,
    updatedAt: now,
  }
}

export function noteToTask(): Workflow {
  return createWorkflow({
    name: 'Note to task',
    description: 'Tidies up a quick note and turns it into a task.',
    triggerInput: JSON.stringify(SAMPLE_RECORDS[0].record, null, 2),
    steps: [
      {
        key: 'format',
        actionType: 'format_text',
        config: { template: '{{trigger.title}}', transform: 'title', outputField: 'title' },
      },
      {
        key: 'task',
        actionType: 'create_task',
        config: { title: '{{steps.format.title}}', priority: 'medium', dueInDays: 2 },
      },
      {
        key: 'notify',
        actionType: 'notify',
        config: { message: 'Task created: {{steps.task.title}}', level: 'success' },
      },
    ],
  })
}
