import { beforeEach, expect, test } from 'vitest'
import { addWorkflow, deleteStep, deleteWorkflow, getSelected, startRun, undoDelete, useStore } from './store'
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
