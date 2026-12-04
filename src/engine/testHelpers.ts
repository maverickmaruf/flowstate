import type { ActionType, Data, Step, Workflow } from './types'

/** Steps are written as [key, actionType, config] and run in the order given. */
export function makeWorkflow(trigger: unknown, steps: [string, ActionType, Data][]): Workflow {
  return {
    id: 'wf',
    name: 'Test workflow',
    description: '',
    triggerType: 'manual',
    triggerInput: typeof trigger === 'string' ? trigger : JSON.stringify(trigger),
    enabled: true,
    steps: steps.map(([key, actionType, config], order): Step => ({ id: `id-${order}`, key, order, actionType, config })),
    createdAt: '2026-12-04T00:00:00.000Z',
    updatedAt: '2026-12-04T00:00:00.000Z',
  }
}
