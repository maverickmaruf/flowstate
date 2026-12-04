import { expect, it } from 'vitest'
import { makeWorkflow } from './testHelpers'
import type { ActionType, Data } from './types'
import { validateWorkflow } from './validation'

const format: [string, ActionType, Data] = [
  'format',
  'format_text',
  { template: '{{trigger.title}}', transform: 'title', outputField: 'title' },
]
const task = (title: string): [string, ActionType, Data] => ['task', 'create_task', { title }]
const condition = (config: Data): [string, ActionType, Data] => [
  'check',
  'condition',
  { path: 'trigger.title', op: 'equals', value: 'x', onFalse: 'stop', ...config },
]
const messages = (steps: [string, ActionType, Data][], trigger: unknown = { title: 'x' }) =>
  validateWorkflow(makeWorkflow(trigger, steps)).map((issue) => issue.message)

it('accepts a valid workflow', () => {
  expect(messages([format, task('{{steps.format.title}}')])).toEqual([])
  expect(messages([condition({ onFalse: 'skip_to:task' }), format, task('x')])).toEqual([])
})

it('reports missing required config on the right step and field', () => {
  expect(validateWorkflow(makeWorkflow({}, [format, ['task', 'create_task', {}]]))).toEqual([
    { stepId: 'id-1', field: 'title', message: 'Task title is required' },
  ])
  expect(messages([task('   ')])).toEqual(['Task title is required'])
})

it('tells a wrong type apart from a missing value', () => {
  expect(messages([['task', 'create_task', { title: 5 }]])).toEqual(['Task title must be text'])
  expect(messages([['task', 'create_task', { title: 'x', dueInDays: 'soon' }]])[0]).toContain('whole number')
})

it('reports unknown steps with a suggestion', () => {
  expect(messages([format, task('{{steps.fromat.title}}')])[0]).toContain('Did you mean "format"?')
})

it('reports references to a later step or to itself', () => {
  expect(messages([task('{{steps.format.title}}'), format])[0]).toContain('has not run yet')
  expect(messages([task('{{steps.task.title}}')])[0]).toContain('has not run yet')
})

it('uses step order, not array position', () => {
  const workflow = makeWorkflow({ title: 'x' }, [format, task('{{steps.format.title}}')])
  workflow.steps.reverse()
  expect(validateWorkflow(workflow)).toEqual([])
})

it('reports duplicate keys on both steps', () => {
  expect(messages([format, format])).toHaveLength(2)
})

it('reports invalid trigger JSON', () => {
  expect(messages([format], '{"title": ')[0]).toContain('not valid JSON')
  expect(messages([format], '[1]')[0]).toContain('must be a JSON object')
})

it('reports malformed variables', () => {
  expect(messages([task('{{trigger.title')])).toEqual(['A variable is missing its closing }}.'])
  expect(messages([task('{{title}}')])[0]).toContain('must start with trigger.')
})

it('reports conditions with a bad path, missing value or backwards jump', () => {
  expect(messages([condition({ path: '{{steps.nope.x}}' })])[0]).toContain('no step called "nope"')
  expect(messages([condition({ value: '' })])).toEqual(['Value to compare with is required'])
  expect(messages([format, condition({ onFalse: 'skip_to:format' })])[0]).toContain('not below this step')
  expect(messages([condition({ path: '{{trigger.a}} {{trigger.b}}' })])).toEqual(['Choose a single field, such as trigger.title'])
})

it('ignores a leftover value that the form hides', () => {
  expect(messages([condition({ op: 'is_empty', value: '{{steps.deleted.x}}' })])).toEqual([])
})

it.each(['user.name', 'title ', '{x}'])('rejects the trigger field %j, which no variable could reach', (field) => {
  expect(messages([task('x')], { [field]: 'x' })[0]).toContain(`Rename the field "${field}"`)
})

it('limits the number of steps and the size of the input', () => {
  const steps = Array.from({ length: 21 }, (_, i): [string, ActionType, Data] => [`task${i}`, 'create_task', { title: 'x' }])
  expect(messages(steps)).toEqual(['A workflow can have up to 20 steps. This one has 21.'])
  expect(messages([task('x')], { title: 'x'.repeat(5000) })[0]).toContain('limited to 5000')
})
