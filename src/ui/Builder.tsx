import { Play } from 'lucide-react'
import { actions } from '../engine/actions'
import { ACTION_TYPES, type Workflow } from '../engine/types'
import { sortSteps, validateWorkflow } from '../engine/validation'
import { addStep, startRun, updateWorkflow, useStore } from '../store'
import { actionForms } from './actionForms'
import { StepCard } from './StepCard'
import { TriggerCard } from './TriggerCard'

export function Builder({ workflow }: { workflow: Workflow }) {
  const { openStepId, showIssues, isRunning, runs, viewedRunId, currentRunId } = useStore()
  const steps = sortSteps(workflow.steps)
  const issues = showIssues ? validateWorkflow(workflow) : []
  const run = viewedRunId === currentRunId ? runs.find((other) => other.id === currentRunId) : undefined

  return (
    <div className="mx-auto max-w-2xl p-4 pb-16 sm:p-6">
      <header className="mb-5 flex items-start gap-4">
        <fieldset disabled={isRunning} className="min-w-0 flex-1">
          <input
            id="workflow-name"
            aria-label="Workflow name"
            placeholder="Name this workflow"
            className="w-full rounded bg-transparent text-2xl font-semibold tracking-tight placeholder:text-muted"
            value={workflow.name}
            onChange={(event) => updateWorkflow(workflow.id, { name: event.target.value })}
          />
          <input
            aria-label="Description"
            placeholder="Add a description"
            className="mt-1 w-full rounded bg-transparent text-muted placeholder:text-muted/70"
            value={workflow.description}
            onChange={(event) => updateWorkflow(workflow.id, { description: event.target.value })}
          />
        </fieldset>
        <button
          className="btn-primary"
          disabled={isRunning || !workflow.enabled}
          title={workflow.enabled ? undefined : 'Enable this workflow to run it'}
          onClick={() => startRun()}
        >
          <Play aria-hidden className="size-4 fill-current" />
          {isRunning ? 'Running' : workflow.enabled ? 'Run' : 'Disabled'}
        </button>
      </header>

      {issues.length > 0 && (
        <div role="alert" className="mb-5 rounded-xl border border-bad bg-bad/8 p-4">
          <p className="font-semibold">
            Fix {issues.length === 1 ? 'this' : `these ${issues.length} things`} before running
          </p>
          <ul className="mt-2 space-y-1">
            {issues.map((issue, i) => {
              const step = steps.find((other) => other.id === issue.stepId)
              return (
                <li key={i}>
                  {step ? (
                    <button
                      className="text-left hover:underline"
                      onClick={() => useStore.setState({ openStepId: step.id })}
                    >
                      <span className="font-mono text-xs text-muted">{step.key || 'step'}</span> {issue.message}
                    </button>
                  ) : (
                    issue.message
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <fieldset disabled={isRunning} className="min-w-0">
        <TriggerCard workflow={workflow} />
        <ol>
          {steps.map((step) => (
            <StepCard
              key={step.id}
              step={step}
              steps={steps}
              triggerInput={workflow.triggerInput}
              open={step.id === openStepId}
              issues={issues.filter((issue) => issue.stepId === step.id)}
              result={run?.stepResults.find((result) => result.stepId === step.id)}
            />
          ))}
        </ol>

        <div className="mx-auto h-6 w-0.5 bg-line" aria-hidden />
        <section aria-label="Add a step" className="rounded-xl border border-dashed border-line p-4">
          <p className="mb-3 font-semibold">{steps.length === 0 ? 'Then do this' : 'Add a step'}</p>
          <div className="flex flex-wrap gap-2">
            {ACTION_TYPES.map((type) => {
              const { icon: Icon, hint } = actionForms[type]
              return (
                <button key={type} className="btn" title={hint} onClick={() => addStep(type)}>
                  <Icon aria-hidden className="size-4 text-muted" />
                  {actions[type].label}
                </button>
              )
            })}
          </div>
        </section>
      </fieldset>
    </div>
  )
}
