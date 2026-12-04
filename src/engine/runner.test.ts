import { describe, expect, it } from 'vitest'
import { runWorkflow } from './runner'
import { makeWorkflow } from './testHelpers'
import type { ActionType, Data, Run } from './types'

async function run(trigger: unknown, steps: [string, ActionType, Data][]): Promise<Run> {
  const outcome = await runWorkflow(makeWorkflow(trigger, steps), { stepDelayMs: 0 })
  if (!outcome.ok) throw new Error(JSON.stringify(outcome.issues))
  return outcome.run
}
const statuses = (result: Run) => result.stepResults.map((step) => step.status)

const format: [string, ActionType, Data] = [
  'format',
  'format_text',
  { template: '{{trigger.title}}', transform: 'title', outputField: 'title' },
]
const task: [string, ActionType, Data] = ['task', 'create_task', { title: '{{steps.format.title}}' }]
const notify: [string, ActionType, Data] = ['notify', 'notify', { message: 'Hello' }]

describe('happy path', () => {
  it('pipes data from step to step', async () => {
    const result = await run({ title: '  buy   oat MILK ' }, [format, task, notify])
    expect(result.status).toBe('success')
    expect(result.finishedAt).not.toBeNull()
    expect(result.stepResults[1]).toMatchObject({
      input: { trigger: { title: '  buy   oat MILK ' }, steps: { format: { title: 'Buy Oat Milk' } } },
      resolvedConfig: { title: 'Buy Oat Milk' },
      output: { title: 'Buy Oat Milk', priority: 'medium', dueDate: null },
    })
  })

  it('sends independent snapshots and reports each successful step', async () => {
    const snapshots: Run[] = []
    const succeeded: string[] = []
    await runWorkflow(makeWorkflow({ title: 'x' }, [format, task]), {
      stepDelayMs: 0,
      onUpdate: (snapshot) => snapshots.push(snapshot),
      onStepSuccess: (step) => succeeded.push(step.key),
    })
    expect(snapshots.map((snapshot) => statuses(snapshot).join())).toEqual([
      'pending,pending',
      'running,pending',
      'success,pending',
      'success,running',
      'success,success',
      'success,success',
    ])
    expect(succeeded).toEqual(['format', 'task'])
  })
})

describe('failure', () => {
  it('stops at the failed step and keeps its input for inspection', async () => {
    const broken: [string, ActionType, Data] = ['task', 'create_task', { title: '{{steps.format.titel}}' }]
    const result = await run({ title: 'x' }, [format, broken, notify])
    expect(result.status).toBe('failed')
    expect(statuses(result)).toEqual(['success', 'failed', 'not_run'])
    expect(result.stepResults[1]).toMatchObject({
      input: { steps: { format: { title: 'X' } } },
      output: null,
      error: { path: 'steps.format.titel', suggestion: 'steps.format.title' },
    })
    expect(result.logs.some((entry) => entry.level === 'error' && entry.message.includes('"task"'))).toBe(true)
  })

  it('fails when a required field resolves to nothing', async () => {
    const result = await run({ title: ' ' }, [format, task])
    expect(result.stepResults[1].error?.message).toContain('Task title is empty')
  })

  it('fails the step, not the app, when its result cannot be delivered', async () => {
    const outcome = await runWorkflow(makeWorkflow({ title: 'x' }, [format, notify]), {
      stepDelayMs: 0,
      onStepSuccess: () => {
        throw new Error('Storage is full')
      },
    })
    expect(outcome).toMatchObject({ ok: true, run: { status: 'failed' } })
    expect(outcome.ok && statuses(outcome.run)).toEqual(['failed', 'not_run'])
    expect(outcome.ok && outcome.run.finishedAt).not.toBeNull()
  })

  it('refuses to run an invalid workflow', async () => {
    const outcome = await runWorkflow(makeWorkflow({}, [['task', 'create_task', {}]]), { stepDelayMs: 0 })
    expect(outcome).toMatchObject({ ok: false, issues: [{ field: 'title' }] })
  })
})

describe('branching', () => {
  const check = (onFalse: string): [string, ActionType, Data] => [
    'check',
    'condition',
    { path: 'trigger.priority', op: 'equals', value: 'high', onFalse },
  ]
  const finalStep: [string, ActionType, Data] = ['final', 'create_task', { title: 'Follow up' }]

  it.each([
    ['high', 'stop', 'success', ['success', 'success', 'success']],
    ['low', 'stop', 'stopped', ['success', 'skipped', 'skipped']],
    ['low', 'skip_to:final', 'success', ['success', 'skipped', 'success']],
    ['low', 'skip_to:notify', 'success', ['success', 'success', 'success']],
  ])('priority %s with %s ends as %s', async (priority, onFalse, status, expected) => {
    const result = await run({ priority }, [check(onFalse), notify, finalStep])
    expect(result.status).toBe(status)
    expect(statuses(result)).toEqual(expected)
  })

  it('explains a reference to a step that was skipped', async () => {
    const reader: [string, ActionType, Data] = ['final', 'create_task', { title: '{{steps.notify.message}}' }]
    const result = await run({ priority: 'low' }, [check('skip_to:final'), notify, reader])
    expect(result.stepResults[2].error?.message).toContain('probably because it was skipped')
  })

  it.each([
    ['not_equals', 'a', 'b', true],
    ['contains', 'urgent fix', 'urgent', true],
    ['contains', 'URGENT fix', 'urgent', true],
    ['contains', ['a', 'B'], 'b', true],
    ['equals', 'High', 'high', false],
    ['gt', 10, '9', true],
    ['lt', '10', '9', false],
    ['is_empty', '  ', '', true],
    ['is_empty', undefined, '', true],
  ])('%s: %j vs %j is %s', async (op, value, expected, passed) => {
    const result = await run({ value }, [['check', 'condition', { path: 'trigger.value', op, value: expected }]])
    expect(result.stepResults[0].output?.passed).toBe(passed)
  })

  it('fails clearly when comparing text as a number', async () => {
    const result = await run({ value: 'abc' }, [['check', 'condition', { path: 'trigger.value', op: 'gt', value: '1' }]])
    expect(result.stepResults[0].error?.message).toBe('Cannot compare "abc" as a number.')
  })
})

describe('actions', () => {
  it.each([
    ['upper', 'Hi there', 'HI THERE'],
    ['lower', 'Hi There', 'hi there'],
    ['trim', '  Hi  ', 'Hi'],
    ['slug', ' Hello, World! ', 'hello-world'],
    ['slug', 'আমার কাজ', 'আমার-কাজ'],
  ])('format_text %s', async (transform, template, expected) => {
    const result = await run({}, [['format', 'format_text', { template, transform, outputField: 'out' }]])
    expect(result.stepResults[0].output).toEqual({ out: expected })
  })

  it('create_task sets the priority and works out the due date', async () => {
    const result = await run({}, [['task', 'create_task', { title: 'Pay rent', priority: 'high', dueInDays: 1 }]])
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(result.stepResults[0].output).toEqual({
      title: 'Pay rent',
      priority: 'high',
      dueDate: tomorrow.toLocaleDateString('en-CA'),
    })
  })

  it('notify fills in its message and rejects a blank one', async () => {
    const message: [string, ActionType, Data] = ['notify', 'notify', { message: '{{trigger.text}}', level: 'warning' }]
    expect((await run({ text: 'Hi' }, [message])).stepResults[0].output).toEqual({ message: 'Hi', level: 'warning' })
    expect((await run({ text: ' ' }, [message])).stepResults[0].error?.message).toContain('Message is empty')
  })

  it('webhook_sim shows the request and rejects bad URLs', async () => {
    const webhook = (url: string): [string, ActionType, Data] => [
      'hook',
      'webhook_sim',
      { url, body: '{"id":"{{trigger.id}}"}' },
    ]
    expect((await run({ id: 7 }, [webhook('https://example.com/{{trigger.id}}')])).stepResults[0].output).toEqual({
      simulated: true,
      method: 'POST',
      url: 'https://example.com/7',
      body: '{"id":"7"}',
    })
    expect((await run({ id: 7 }, [webhook('javascript:alert(1)')])).status).toBe('failed')
  })
})
