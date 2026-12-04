import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { runWorkflow } from './engine/runner'
import type { ActionType, Data, Run, Step, Workflow } from './engine/types'
import { sortSteps } from './engine/validation'
import { readSaved, type OutboxItem } from './saved'
import { createWorkflow, noteToTask } from './templates'
import { actionForms } from './ui/actionForms'
import { focusProblem } from './ui/focusProblem'

/** openStepId when the trigger card is open. */
export const TRIGGER = 'trigger'

const RUNS_PER_WORKFLOW = 20
const OUTBOX_LIMIT = 100
const TOAST_MS = 5000
const UNDO_MS = 8000

interface State {
  workflows: Workflow[]
  /** Newest first. */
  runs: Run[]
  /** Newest first. */
  outbox: OutboxItem[]
  /** Notifications currently popped up on screen. */
  toasts: OutboxItem[]
  openTab: ActionType
  selectedId: string | null
  /** Step whose form is open in the builder. */
  openStepId: string | null
  /** Step shown in the Run Inspector. */
  inspectedStepId: string | null
  /** Run shown in the Run Inspector. Null means the latest. */
  viewedRunId: string | null
  /** Run whose results still match the steps in the builder. Cleared by any edit. */
  currentRunId: string | null
  /** The steps or input changed after the latest run. */
  editedSinceRun: boolean
  /** The last deletion, while it can still be taken back. */
  undo: { message: string; restore: () => void } | null
  /** Validation issues stay hidden until the user first tries to run. */
  showIssues: boolean
  isRunning: boolean
  saveFailed: boolean
}

/** Storage can be full or blocked. The app keeps working and tells the user. */
const storage = createJSONStorage<Partial<State>>(() => ({
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      queueMicrotask(() => {
        if (!useStore.getState().saveFailed) useStore.setState({ saveFailed: true })
      })
    }
  },
  removeItem: (name) => localStorage.removeItem(name),
}))

const starter = noteToTask()

export const useStore = create<State>()(
  persist(
    (): State => ({
      workflows: [starter],
      runs: [],
      outbox: [],
      toasts: [],
      openTab: 'create_task',
      selectedId: starter.id,
      openStepId: null,
      inspectedStepId: null,
      viewedRunId: null,
      currentRunId: null,
      editedSinceRun: false,
      undo: null,
      showIssues: false,
      isRunning: false,
      saveFailed: false,
    }),
    {
      name: 'flowstate', // the app's first name, kept so saved workflows still load
      version: 1,
      storage,
      partialize: ({ workflows, runs, outbox, selectedId }) => ({
        workflows,
        outbox,
        selectedId,
        runs: runs.filter((run) => run.status !== 'running'),
      }),
      migrate: (saved) => saved as Partial<State>, // "merge" checks every item, whatever version saved it
      merge: (saved, current) => ({ ...current, ...readSaved(saved, current.selectedId), currentRunId: null }),
    },
  ),
)

const { getState: get, setState: set } = useStore

const nothingSelected = {
  openStepId: null,
  inspectedStepId: null,
  viewedRunId: null,
  currentRunId: null,
  editedSinceRun: false,
  showIssues: false,
}

export function getSelected({ workflows, selectedId }: State): Workflow | undefined {
  return workflows.find((workflow) => workflow.id === selectedId)
}

export function selectWorkflow(id: string) {
  set({ selectedId: id, ...nothingSelected })
}

export function addWorkflow(workflow = createWorkflow()) {
  set(({ workflows }) => ({ workflows: [...workflows, workflow], selectedId: workflow.id, ...nothingSelected }))
  if (workflow.steps.length === 0) set({ openStepId: TRIGGER })
}

export function duplicateWorkflow(source: Workflow) {
  addWorkflow(createWorkflow({ ...source, name: `${source.name} copy`, steps: sortSteps(source.steps) }))
}

function offerUndo(message: string, restore: () => void) {
  const undo = { message, restore }
  set({ undo })
  setTimeout(() => {
    if (get().undo === undo) set({ undo: null })
  }, UNDO_MS)
}

export function undoDelete() {
  const { undo } = get()
  set({ undo: null })
  undo?.restore()
}

export function deleteWorkflow(id: string) {
  const before = get()
  const index = before.workflows.findIndex((workflow) => workflow.id === id)
  const deleted = before.workflows[index]
  const deletedRuns = before.runs.filter((run) => run.workflowId === id)
  offerUndo(`Deleted "${deleted.name}"`, () =>
    set(({ workflows, runs }) => ({
      workflows: workflows.toSpliced(index, 0, deleted),
      runs: [...runs, ...deletedRuns],
      selectedId: id,
      ...nothingSelected,
    })),
  )
  set((state) => {
    const workflows = state.workflows.filter((workflow) => workflow.id !== id)
    const runs = state.runs.filter((run) => run.workflowId !== id)
    if (state.selectedId !== id) return { workflows, runs }
    return { workflows, runs, selectedId: workflows[0]?.id ?? null, ...nothingSelected }
  })
}

export function updateWorkflow(id: string, patch: Partial<Workflow>) {
  const changesRun = !!patch.steps || patch.triggerInput !== undefined
  set(({ workflows, currentRunId, editedSinceRun }) => ({
    workflows: workflows.map((workflow) =>
      workflow.id === id ? { ...workflow, ...patch, updatedAt: new Date().toISOString() } : workflow,
    ),
    currentRunId: changesRun ? null : currentRunId,
    editedSinceRun: editedSinceRun || (changesRun && currentRunId !== null),
  }))
}

function updateSteps(change: (steps: Step[]) => Step[]) {
  const workflow = getSelected(get())
  if (!workflow) return
  const steps = change(sortSteps(workflow.steps)).map((step, order) => ({ ...step, order }))
  updateWorkflow(workflow.id, { steps })
}

export function addStep(actionType: ActionType, index: number) {
  const id = crypto.randomUUID()
  const { baseKey, defaults } = actionForms[actionType]
  updateSteps((steps) => {
    let key = baseKey
    for (let n = 2; steps.some((step) => step.key === key); n++) key = `${baseKey}${n}`
    return steps.toSpliced(index, 0, { id, key, order: index, actionType, config: { ...defaults } })
  })
  set({ openStepId: id, showIssues: false })
}

export function updateStep(id: string, patch: Partial<Step>) {
  updateSteps((steps) => steps.map((step) => (step.id === id ? { ...step, ...patch } : step)))
}

export function moveStep(id: string, by: -1 | 1) {
  updateSteps((steps) => {
    const from = steps.findIndex((step) => step.id === id)
    const moved = [...steps]
    moved.splice(from + by, 0, ...moved.splice(from, 1))
    return moved
  })
}

export function deleteStep(id: string) {
  const workflow = getSelected(get())
  const deleted = workflow?.steps.find((step) => step.id === id)
  if (!workflow || !deleted) return
  offerUndo(`Deleted step "${deleted.key}"`, () => {
    if (get().selectedId !== workflow.id) selectWorkflow(workflow.id)
    updateSteps((steps) => steps.toSpliced(deleted.order, 0, deleted))
  })
  updateSteps((steps) => steps.filter((step) => step.id !== id))
}

export function toggleStep(id: string) {
  set(({ openStepId }) => ({ openStepId: openStepId === id ? null : id, inspectedStepId: id }))
}

function deliver(workflowName: string, actionType: ActionType, data: Data, runId: string) {
  if (actionType === 'format_text' || actionType === 'condition') return
  const item: OutboxItem = {
    id: crypto.randomUUID(),
    runId,
    ts: new Date().toISOString(),
    workflowName,
    actionType,
    data,
    done: false,
  }
  set(({ outbox }) => ({ outbox: [item, ...outbox].slice(0, OUTBOX_LIMIT) }))
  if (actionType === 'notify') {
    set(({ toasts }) => ({ toasts: [...toasts, item] }))
    setTimeout(() => dismissToast(item.id), TOAST_MS)
  } else {
    set({ openTab: actionType }) // a toast already shows notifications, so only tasks and webhooks switch tabs
  }
}

/** Picks up changes saved by another tab, so two open tabs never overwrite each other. */
export function syncFromOtherTab({ key }: StorageEvent) {
  if (key === useStore.persist.getOptions().name && !get().isRunning) void useStore.persist.rehydrate()
}

export function dismissToast(id: string) {
  set(({ toasts }) => ({ toasts: toasts.filter((toast) => toast.id !== id) }))
}

export function toggleDone(id: string) {
  set(({ outbox }) => ({ outbox: outbox.map((item) => (item.id === id ? { ...item, done: !item.done } : item)) }))
}

export function clearOutbox(actionType: ActionType) {
  set(({ outbox }) => ({ outbox: outbox.filter((item) => item.actionType !== actionType) }))
}

/**
 * Runs the selected workflow, optionally with the input of an earlier run.
 * Re-running a failed run replaces what it created, so a retry never leaves duplicate tasks.
 */
export async function startRun(rerunOf?: Run) {
  const workflow = getSelected(get())
  if (!workflow || !workflow.enabled || get().isRunning) return

  set({ isRunning: true })
  try {
    const outcome = await runWorkflow(
      rerunOf ? { ...workflow, triggerInput: JSON.stringify(rerunOf.input) } : workflow,
      {
        onStepSuccess: (step, output, runId) => deliver(workflow.name, step.actionType, output, runId),
        onUpdate: (run) =>
          set(({ runs, outbox }) => {
            const earlier = runs.filter((other) => other.id !== run.id)
            const own = [run, ...earlier.filter((other) => other.workflowId === run.workflowId)]
            return {
              runs: [
                ...own.slice(0, RUNS_PER_WORKFLOW),
                ...earlier.filter((other) => other.workflowId !== run.workflowId),
              ],
              outbox: rerunOf?.status === 'failed' ? outbox.filter(({ runId }) => runId !== rerunOf.id) : outbox,
              viewedRunId: run.id,
              currentRunId: run.id,
              editedSinceRun: false,
              inspectedStepId: run.stepResults.findLast((result) => result.input)?.stepId ?? null,
              openStepId: run.stepResults.find((result) => result.status === 'failed')?.stepId ?? null,
              showIssues: false,
            }
          }),
      },
    )
    if (!outcome.ok) {
      const [first] = outcome.issues
      set({ showIssues: true, openStepId: first?.field === 'triggerInput' ? TRIGGER : (first?.stepId ?? null) })
      focusProblem(first?.stepId)
    }
  } finally {
    set({ isRunning: false })
  }
}
