import { expect, it } from 'vitest'
import { runWorkflow } from './engine/runner'
import { validateWorkflow } from './engine/validation'
import { templates } from './templates'
import { exportWorkflow, importWorkflow } from './transfer'

it('round-trips a workflow with fresh ids', () => {
  const original = templates[0]()
  const result = importWorkflow(exportWorkflow(original))
  if (!result.ok) throw new Error(result.errors.join())
  expect(exportWorkflow(result.workflow)).toBe(exportWorkflow(original))
  expect(result.workflow.id).not.toBe(original.id)
  expect(result.workflow.steps[0].id).not.toBe(original.steps[0].id)
})

it('explains what is wrong with a bad file', () => {
  expect(importWorkflow('{nope')).toEqual({ ok: false, errors: ['This file is not valid JSON.'] })
  expect(importWorkflow(' '.repeat(200_000))).toEqual({ ok: false, errors: ['This file is too large. The limit is 100 KB.'] })
  expect(importWorkflow('[]')).toMatchObject({ ok: false })

  const nested = JSON.parse(exportWorkflow(templates[0]()))
  nested.steps[0].config.template = { toString: 1 }
  expect(importWorkflow(JSON.stringify(nested))).toEqual({
    ok: false,
    errors: ['Step 1, config, template: Must be text or a number'],
  })

  const file = JSON.parse(exportWorkflow(templates[0]()))
  file.steps[1].actionType = 'run_shell'
  delete file.name
  const result = importWorkflow(JSON.stringify(file))
  expect(result.ok).toBe(false)
  if (!result.ok) {
    expect(result.errors.some((error) => error.startsWith('name: '))).toBe(true)
    expect(result.errors.some((error) => error.startsWith('Step 2, actionType: '))).toBe(true)
  }
})

it('every template can start, and only "Broken on purpose" fails', async () => {
  for (const template of templates) {
    const workflow = template()
    expect(validateWorkflow(workflow)).toEqual([])
    const outcome = await runWorkflow(workflow, { stepDelayMs: 0 })
    expect(outcome.ok && outcome.run.status).toBe(workflow.name === 'Broken on purpose' ? 'failed' : 'success')
  }
})
