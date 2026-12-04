import { Bell, GitBranch, ListTodo, Type, Webhook, type LucideIcon } from 'lucide-react'
import { stringify } from '../engine/resolver'
import type { ActionType, Data } from '../engine/types'

/** "template" accepts {{variables}}, "path" is a single variable, "onFalse" picks a later step. */
export interface FieldSpec {
  name: string
  label: string
  kind: 'template' | 'path' | 'text' | 'number' | 'select' | 'onFalse'
  options?: Record<string, string>
  placeholder?: string
  hidden?: (config: Data) => boolean
  /** Variable fields take the full row unless this is set. */
  half?: boolean
}

interface ActionForm {
  icon: LucideIcon
  hint: string
  baseKey: string
  defaults: Data
  fields: FieldSpec[]
  /** One line shown on the closed card. */
  summary: (config: Data) => string
  /** One line shown once the step has run. Defaults to listing the output. */
  outcome?: (output: Data, config: Data) => string
  /** Fields later steps can read. */
  outputs: (config: Data) => string[]
}

const comparisons: Record<string, string> = {
  equals: 'equals',
  not_equals: 'does not equal',
  contains: 'contains',
  gt: 'is greater than',
  lt: 'is less than',
  is_empty: 'is empty',
}

/** "stop" -> "stop here", "skip_to:task" -> 'skip to "task"' */
export function describeJump(onFalse: unknown): string {
  return onFalse === 'stop' ? 'stop here' : `skip to "${`${onFalse}`.replace('skip_to:', '')}"`
}

export const actionForms: Record<ActionType, ActionForm> = {
  format_text: {
    icon: Type,
    hint: 'Clean up or combine text',
    baseKey: 'format',
    defaults: { template: '', transform: 'title', outputField: 'text' },
    fields: [
      { name: 'template', label: 'Text', kind: 'template', placeholder: 'Type text or pick a value below' },
      {
        name: 'transform',
        label: 'Change it to',
        kind: 'select',
        options: {
          title: 'Title Case',
          upper: 'UPPERCASE',
          lower: 'lowercase',
          trim: 'Trimmed spaces',
          slug: 'web-friendly-slug',
        },
      },
      { name: 'outputField', label: 'Save result as', kind: 'text' },
    ],
    summary: (config) => `${config.template}`,
    outputs: (config) => [`${config.outputField}`],
  },
  condition: {
    icon: GitBranch,
    hint: 'Continue only if something is true',
    baseKey: 'check',
    defaults: { path: '', op: 'equals', value: '', onFalse: 'stop' },
    fields: [
      { name: 'path', label: 'Field to check', kind: 'path', placeholder: 'trigger.priority' },
      { name: 'op', label: 'Comparison', kind: 'select', options: comparisons },
      {
        name: 'value',
        label: 'Value to compare with',
        kind: 'template',
        half: true,
        hidden: (config) => config.op === 'is_empty',
      },
      { name: 'onFalse', label: 'If false', kind: 'onFalse' },
    ],
    summary: ({ path, op, value, onFalse }) =>
      path
        ? `if ${path} ${comparisons[`${op}`]} ${op === 'is_empty' ? '' : value}, otherwise ${describeJump(onFalse)}`
        : '',
    outcome: ({ passed, actual }, { onFalse }) =>
      `${passed ? 'True' : 'False'}, the value is "${stringify(actual)}": ${passed ? 'continue' : describeJump(onFalse)}`,
    outputs: () => ['passed', 'actual'],
  },
  create_task: {
    icon: ListTodo,
    hint: 'Add a task to the board',
    baseKey: 'task',
    defaults: { title: '', priority: 'medium' },
    fields: [
      { name: 'title', label: 'Task title', kind: 'template', placeholder: 'What needs doing?' },
      {
        name: 'priority',
        label: 'Priority',
        kind: 'select',
        options: { low: 'Low', medium: 'Medium', high: 'High' },
      },
      { name: 'dueInDays', label: 'Due in days', kind: 'number', placeholder: 'No due date' },
    ],
    summary: (config) => `${config.title}`,
    outputs: () => ['title', 'priority', 'dueDate'],
  },
  notify: {
    icon: Bell,
    hint: 'Show a message',
    baseKey: 'notify',
    defaults: { message: '', level: 'info' },
    fields: [
      { name: 'message', label: 'Message', kind: 'template' },
      {
        name: 'level',
        label: 'Level',
        kind: 'select',
        options: { info: 'Info', success: 'Success', warning: 'Warning', error: 'Error' },
      },
    ],
    summary: (config) => `${config.message}`,
    outputs: () => ['message', 'level'],
  },
  webhook_sim: {
    icon: Webhook,
    hint: 'Preview a request. Nothing is sent',
    baseKey: 'webhook',
    defaults: { method: 'POST', url: 'https://example.com/hook', body: '' },
    fields: [
      {
        name: 'method',
        label: 'Method',
        kind: 'select',
        options: { GET: 'GET', POST: 'POST', PUT: 'PUT', PATCH: 'PATCH', DELETE: 'DELETE' },
      },
      { name: 'url', label: 'URL', kind: 'template' },
      { name: 'body', label: 'Body', kind: 'template' },
    ],
    summary: (config) => `${config.method} ${config.url}`,
    outputs: () => ['method', 'url', 'body'],
  },
}
