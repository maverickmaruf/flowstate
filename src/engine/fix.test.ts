import { expect, it } from 'vitest'
import { applySuggestion } from './fix'
import { runWorkflow } from './runner'
import { makeWorkflow } from './testHelpers'

it.each([
  ['create_task', { title: 'Do {{ trigger.titel }} and {{trigger.titel}}', priority: 'low' }],
  ['condition', { path: 'trigger.titel', op: 'equals', value: 'x' }],
] as const)('repairs a failed %s step so the next run succeeds', async (actionType, config) => {
  const workflow = makeWorkflow({ title: 'x' }, [['step', actionType, config]])
  const failed = await runWorkflow(workflow, { stepDelayMs: 0 })
  const error = failed.ok && failed.run.stepResults[0].error
  if (!error) throw new Error('expected the step to fail')

  const fixed = applySuggestion(workflow.steps[0], error)
  if (!fixed) throw new Error('expected a fix')
  workflow.steps[0].config = fixed
  const rerun = await runWorkflow(workflow, { stepDelayMs: 0 })
  expect(rerun.ok && rerun.run.status).toBe('success')
  expect(applySuggestion(workflow.steps[0], error)).toBeNull()
})
