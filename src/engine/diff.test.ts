import { expect, it } from 'vitest'
import { diffOutput } from './diff'
import { runWorkflow } from './runner'
import { makeWorkflow } from './testHelpers'

it('compares output only with values the step used', async () => {
  const outcome = await runWorkflow(
    makeWorkflow({ title: ' milk ', priority: 'low' }, [
      ['format', 'format_text', { template: '{{trigger.title}}', transform: 'title', outputField: 'title' }],
      ['task', 'create_task', { title: '{{steps.format.title}}', priority: 'high' }],
    ]),
    { stepDelayMs: 0 },
  )
  if (!outcome.ok) throw new Error('invalid workflow')
  const [format, task] = outcome.run.stepResults
  expect(diffOutput(format)).toEqual([{ field: 'title', kind: 'changed', before: ' milk ', after: 'Milk' }])
  expect(diffOutput(task).map(({ field, kind }) => [field, kind])).toEqual([
    ['title', 'same'],
    ['priority', 'added'],
    ['dueDate', 'added'],
  ])
})
