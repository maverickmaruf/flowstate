import { beforeEach, expect, test, vi } from 'vitest'
import { addWorkflow, deleteStep, deleteWorkflow, getSelected, startRun, undoDelete, updateStep, useStore } from './store'
import { noteToTask } from './templates'

const keys = () => getSelected(useStore.getState())?.steps.map((step) => step.key)

beforeEach(() => {
  useStore.setState({ workflows: [], runs: [], undo: null })
  addWorkflow(noteToTask())
})

test('undo puts a deleted step back in its place', () => {
  const before = keys()
  const workflow = getSelected(useStore.getState())!
  deleteStep(workflow.steps[1].id)
  expect(keys()).toHaveLength(before!.length - 1)

  addWorkflow() // undo still works after moving to another workflow
  undoDelete()
  expect(useStore.getState().selectedId).toBe(workflow.id)
  expect(keys()).toEqual(before)
})

test('undo restores a deleted workflow with its run history', async () => {
  await startRun()
  const { selectedId, workflows, runs } = useStore.getState()
  expect(runs).toHaveLength(1)

  deleteWorkflow(selectedId!)
  expect(useStore.getState()).toMatchObject({ workflows: [], runs: [] })

  undoDelete()
  expect(useStore.getState()).toMatchObject({ workflows, runs, selectedId, undo: null })
})

test('editing after a run marks the run as out of date until the next one', async () => {
  await startRun()
  expect(useStore.getState().editedSinceRun).toBe(false)
  deleteStep(getSelected(useStore.getState())!.steps[2].id)
  expect(useStore.getState().editedSinceRun).toBe(true)
  await startRun()
  expect(useStore.getState().editedSinceRun).toBe(false)
})

const tasks = () => useStore.getState().outbox.filter((item) => item.actionType === 'create_task')

test('a three-step workflow runs, delivers its results and can be inspected', async () => {
  useStore.setState({ outbox: [] })
  await startRun()
  const { runs, outbox, isRunning } = useStore.getState()
  expect(isRunning).toBe(false)
  expect(runs[0].status).toBe('success')
  expect(runs[0].stepResults.map(({ stepKey, status }) => [stepKey, status])).toEqual([
    ['format', 'success'],
    ['task', 'success'],
    ['notify', 'success'],
  ])
  expect(outbox.map((item) => item.data.message ?? item.data.title)).toEqual(['Task created: Buy Oat Milk', 'Buy Oat Milk'])
})

test('re-running a failed run replaces what it created, but a successful run is kept', async () => {
  useStore.setState({ outbox: [] })
  const { id } = getSelected(useStore.getState())!.steps[2]
  updateStep(id, { config: { message: '{{steps.task.titel}}' } })
  await startRun()
  expect(useStore.getState().runs[0].status).toBe('failed')
  expect(tasks()).toHaveLength(1)

  updateStep(id, { config: { message: '{{steps.task.title}}' } })
  await startRun(useStore.getState().runs[0])
  expect(useStore.getState().runs.map((run) => run.status)).toEqual(['success', 'failed'])
  expect(tasks()).toHaveLength(1)

  await startRun(useStore.getState().runs[0])
  expect(tasks()).toHaveLength(2)
})

test('a second run cannot start while one is in progress', async () => {
  await Promise.all([startRun(), startRun()])
  expect(useStore.getState().runs).toHaveLength(1)
})

test('an invalid workflow does not start and opens the step to fix', async () => {
  vi.stubGlobal('document', { getElementById: () => null })
  const { id } = getSelected(useStore.getState())!.steps[1]
  updateStep(id, { config: {} })
  await startRun()
  expect(useStore.getState()).toMatchObject({ runs: [], isRunning: false, showIssues: true, openStepId: id })
})
