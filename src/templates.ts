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

function ticketTriage(): Workflow {
  return createWorkflow({
    name: 'Support ticket triage',
    description: 'Alerts the team about urgent tickets and creates a reply task for every ticket.',
    triggerType: 'sample_record',
    triggerInput: JSON.stringify(SAMPLE_RECORDS[1].record, null, 2),
    steps: [
      {
        key: 'urgent',
        actionType: 'condition',
        config: { path: 'trigger.priority', op: 'equals', value: 'high', onFalse: 'skip_to:task' },
      },
      {
        key: 'alert',
        actionType: 'notify',
        config: { message: 'Urgent ticket from {{trigger.customer}}: {{trigger.subject}}', level: 'warning' },
      },
      {
        key: 'task',
        actionType: 'create_task',
        config: { title: 'Reply to {{trigger.customer}}', priority: 'medium', dueInDays: 1 },
      },
    ],
  })
}

function urgentNotes(): Workflow {
  return createWorkflow({
    name: 'Urgent notes only',
    description: 'Creates a task if the title mentions "urgent". Any other note stops the run.',
    triggerInput: JSON.stringify(SAMPLE_RECORDS[3].record, null, 2),
    steps: [
      {
        key: 'urgent',
        actionType: 'condition',
        config: { path: 'trigger.title', op: 'contains', value: 'urgent', onFalse: 'stop' },
      },
      {
        key: 'task',
        actionType: 'create_task',
        config: { title: 'Handle {{trigger.title}}', priority: 'high', dueInDays: 0 },
      },
      {
        key: 'notify',
        actionType: 'notify',
        config: { message: 'Urgent task added for {{trigger.author}}', level: 'warning' },
      },
    ],
  })
}

function brokenOnPurpose(): Workflow {
  const workflow = noteToTask()
  return {
    ...workflow,
    name: 'Broken on purpose',
    description: 'The task step has a typo. Run it to see how the error is explained.',
    steps: workflow.steps.map((step) =>
      step.key === 'task' ? { ...step, config: { ...step.config, title: '{{steps.format.titel}}' } } : step,
    ),
  }
}

export const templates = [noteToTask, ticketTriage, urgentNotes, brokenOnPurpose]
