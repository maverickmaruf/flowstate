import { Play } from 'lucide-react'
import { Fragment, useState } from 'react'
import type { Workflow } from '../engine/types'
import { sortSteps, validateWorkflow } from '../engine/validation'
import { addStep, startRun, TRIGGER, updateWorkflow, useStore } from '../store'
import { findBranches } from './branches'
import { focusProblem } from './focusProblem'
import { StepCard } from './StepCard'
import { StepPalette } from './StepPalette'
import { TriggerCard } from './TriggerCard'

export function Builder({ workflow }: { workflow: Workflow }) {
  const { openStepId, showIssues, isRunning, runs, viewedRunId, currentRunId } = useStore()
  const [insertAt, setInsertAt] = useState<number | null>(null)
  const steps = sortSteps(workflow.steps)
  const branches = findBranches(steps)
  const issues = showIssues ? validateWorkflow(workflow) : []
  const run = viewedRunId === currentRunId ? runs.find((other) => other.id === currentRunId) : undefined

  return (
    <div className="mx-auto max-w-2xl px-5 pt-2 pb-16 sm:px-10">
      <header className="sticky top-0 z-10 -mx-5 mb-3 flex items-start gap-4 bg-ink px-5 pt-4 pb-2 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-linear-to-b after:from-ink sm:-mx-10 sm:px-10">
        <fieldset disabled={isRunning} className="min-w-0 flex-1">
          <input
            id="workflow-name"
            aria-label="Workflow name"
            aria-invalid={issues.some((issue) => issue.field === 'name')}
            placeholder="Name this workflow"
            className="w-full truncate rounded bg-transparent text-2xl font-semibold tracking-tight placeholder:text-muted"
            value={workflow.name}
            onChange={(event) => updateWorkflow(workflow.id, { name: event.target.value })}
          />
          <input
            aria-label="Description"
            placeholder="Add a description"
            className="mt-1 w-full truncate rounded bg-transparent text-muted placeholder:text-muted/70"
            value={workflow.description}
            onChange={(event) => updateWorkflow(workflow.id, { description: event.target.value })}
          />
        </fieldset>
        <button
          className="btn-primary"
          disabled={isRunning || !workflow.enabled}
          title={workflow.enabled ? 'Run (Ctrl+Enter)' : 'Enable this workflow to run it'}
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
                      onClick={() => {
                        useStore.setState({ openStepId: step.id })
                        focusProblem(step.id)
                      }}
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
        <TriggerCard workflow={workflow} open={openStepId === TRIGGER} runInput={run?.input} />
        <ol>
          {steps.map((step, index) => (
            <Fragment key={step.id}>
              {insertAt === index && (
                <li className="pt-8">
                  <StepPalette
                    title="Insert a step here"
                    onCancel={() => setInsertAt(null)}
                    onPick={(type) => {
                      addStep(type, index)
                      setInsertAt(null)
                    }}
                  />
                </li>
              )}
              <StepCard
                step={step}
                steps={steps}
                triggerInput={workflow.triggerInput}
                open={step.id === openStepId}
                issues={issues.filter((issue) => issue.stepId === step.id)}
                results={run?.stepResults ?? []}
                branches={branches}
                onInsert={() => setInsertAt(index)}
              />
            </Fragment>
          ))}
        </ol>

        <div aria-hidden className="mx-auto h-8 w-0 border-l-2 border-dashed border-wire" />
        <StepPalette
          title={steps.length === 0 ? 'Then do this' : 'Add a step'}
          onPick={(type) => addStep(type, steps.length)}
        />
      </fieldset>
    </div>
  )
}
