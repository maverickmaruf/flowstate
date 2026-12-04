import { actions } from './actions'
import type { ActionResult } from './actions/action'
import { findReferences, resolveConfig, UnresolvedVariableError } from './resolver'
import { parseTriggerInput } from './trigger'
import type { Data, LogEntry, Run, RunContext, Step, StepResult, ValidationIssue, Workflow } from './types'
import { sortSteps, validateWorkflow } from './validation'

export interface RunOptions {
  /** Pause before each step so people can follow the run. Not counted in durationMs. */
  stepDelayMs?: number
  /** Called with a fresh snapshot after every state change. */
  onUpdate?: (run: Run) => void
  /** Delivers a step's result, e.g. puts a created task on the board. If it throws, the step fails. */
  onStepSuccess?: (step: Step, output: Data, runId: string) => void
}

export type RunOutcome = { ok: true; run: Run } | { ok: false; issues: ValidationIssue[] }

/**
 * Runs the steps in order. A failed step fails the run and the rest are "not_run".
 * A false condition is not a failure: the steps it jumps over are "skipped".
 */
export async function runWorkflow(workflow: Workflow, options: RunOptions = {}): Promise<RunOutcome> {
  const { stepDelayMs = 400, onUpdate, onStepSuccess } = options

  const issues = validateWorkflow(workflow)
  const trigger = parseTriggerInput(workflow.triggerInput)
  if (issues.length > 0 || !trigger.ok) return { ok: false, issues }

  const steps = sortSteps(workflow.steps)
  const context: RunContext = { trigger: trigger.data, steps: {} }
  const run: Run = {
    id: crypto.randomUUID(),
    workflowId: workflow.id,
    input: trigger.data,
    status: 'running',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    stepResults: steps.map((step) => ({
      stepId: step.id,
      stepKey: step.key,
      actionType: step.actionType,
      status: 'pending',
      input: null,
      resolvedConfig: null,
      output: null,
      durationMs: 0,
    })),
    logs: [],
  }

  const log = (level: LogEntry['level'], message: string, stepId?: string) => {
    run.logs.push({ ts: new Date().toISOString(), level, stepId, message })
    onUpdate?.(structuredClone(run))
  }
  const passOver = (results: StepResult[], status: 'skipped' | 'not_run', reason: string) => {
    for (const result of results) {
      result.status = status
      log('warn', `Step "${result.stepKey}" ${reason}`, result.stepId)
    }
  }

  log('info', `Run started: ${workflow.name}`)

  let index = 0
  while (index < steps.length) {
    const step = steps[index]
    const result = run.stepResults[index]
    const action = actions[step.actionType]

    result.status = 'running'
    result.input = structuredClone(context)
    log('info', `Step "${step.key}" started`, step.id)
    if (stepDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, stepDelayMs))

    const startedAt = performance.now()
    let outcome: ActionResult
    try {
      const config = action.schema.parse(step.config) as Data
      result.reads = Object.values(config).flatMap((value) => (typeof value === 'string' ? findReferences(value) : []))
      result.resolvedConfig = resolveConfig(config, context)
      outcome = action.run(result.resolvedConfig, { context, now: new Date() })
      onStepSuccess?.(step, structuredClone(outcome.output), run.id)
    } catch (error) {
      const detail = error instanceof UnresolvedVariableError ? error.detail : { message: (error as Error).message }
      result.durationMs = performance.now() - startedAt
      result.status = 'failed'
      result.error = detail
      run.status = 'failed'
      log('error', `Step "${step.key}" failed: ${detail.message}`, step.id)
      passOver(run.stepResults.slice(index + 1), 'not_run', `did not run because "${step.key}" failed`)
      break
    }

    result.durationMs = performance.now() - startedAt
    result.status = 'success'
    result.output = structuredClone(outcome.output)
    context.steps[step.key] = outcome.output
    log('success', `Step "${step.key}" succeeded`, step.id)

    let nextIndex = index + 1
    if (outcome.next) {
      const { next } = outcome
      if (next.type === 'stop') run.status = 'stopped'
      nextIndex = next.type === 'stop' ? steps.length : steps.findIndex((other) => other.key === next.stepKey)
      passOver(run.stepResults.slice(index + 1, nextIndex), 'skipped', `skipped because "${step.key}" was false`)
    }
    index = nextIndex
  }

  if (run.status === 'running') run.status = 'success'
  run.finishedAt = new Date().toISOString()
  const [level, summary] = {
    success: ['success', 'Run succeeded'] as const,
    stopped: ['warn', 'Run stopped by a condition'] as const,
    failed: ['error', 'Run failed'] as const,
  }[run.status]
  log(level, summary)
  return { ok: true, run }
}
