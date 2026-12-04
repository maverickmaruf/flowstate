import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { actions } from '../engine/actions'
import { stringify } from '../engine/resolver'
import { parseTriggerInput } from '../engine/trigger'
import type { Step, StepResult, ValidationIssue } from '../engine/types'
import { deleteStep, moveStep, toggleStep, updateStep } from '../store'
import { actionForms } from './actionForms'
import type { Branch } from './branches'
import { FieldInput } from './FieldInput'
import { FixButton } from './FixButton'
import { StatusBadge } from './status'
import { TemplateText } from './TemplateText'
import { Wire } from './Wire'

interface Props {
  step: Step
  steps: Step[]
  triggerInput: string
  open: boolean
  issues: ValidationIssue[]
  /** Results in step order. Empty unless they still match the steps as edited. */
  results: StepResult[]
  branches: Branch[]
  onInsert: () => void
}

function availableVariables(earlierSteps: Step[], triggerInput: string): string[] {
  const trigger = parseTriggerInput(triggerInput)
  return [
    ...(trigger.ok ? Object.keys(trigger.data).map((field) => `trigger.${field}`) : []),
    ...earlierSteps.flatMap((step) =>
      actionForms[step.actionType].outputs(step.config).map((field) => `steps.${step.key}.${field}`),
    ),
  ]
}

function borderColor(result: StepResult | undefined, hasIssues: boolean): string {
  if (hasIssues || result?.status === 'failed') return 'border-bad ring-4 ring-bad/10'
  if (result?.status === 'running') return 'border-busy ring-4 ring-busy/15'
  if (result?.status === 'success') return 'border-ok/50'
  return 'border-line'
}

export function StepCard({ step, steps, triggerInput, open, issues, results, branches, onInsert }: Props) {
  const { icon: Icon, defaults, fields, summary, outcome } = actionForms[step.actionType]
  const index = steps.indexOf(step)
  const errorFor = (field: string) => issues.find((issue) => issue.field === field)?.message
  const result: StepResult | undefined = results[index]
  const card = useRef<HTMLElement>(null)
  const isRunning = result?.status === 'running'

  useEffect(() => {
    if (isRunning) card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isRunning])

  const passedOver = result?.status === 'skipped' || result?.status === 'not_run'

  return (
    <li className="relative isolate">
      <Wire index={index} steps={steps} branches={branches} results={results} onInsert={onInsert} />
      <section
        id={step.id}
        ref={card}
        aria-label={`Step ${index + 1}: ${step.key}`}
        className={`scroll-mb-14 rounded-xl border bg-panel transition duration-300 ${borderColor(result, issues.length > 0)} ${passedOver ? 'border-dashed' : ''}`}
      >
        <button
          className="flex w-full items-center gap-3 rounded-xl p-3 text-left"
          aria-expanded={open}
          onClick={() => toggleStep(step.id)}
        >
          <span className="icon-tile">
            <Icon aria-hidden className="size-4.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{actions[step.actionType].label}</span>
            <span className="ml-2 font-mono text-xs text-muted">{step.key}</span>
            {!open && (
              <span className="block truncate text-muted">
                <TemplateText text={summary({ ...defaults, ...step.config }).trim() || 'Not set up yet'} />
              </span>
            )}
          </span>
          {result && <StatusBadge status={result.status} />}
        </button>

        {result?.error && (
          <div className="px-4 pb-4">
            <p className="wrap-anywhere text-bad">{result.error.message}</p>
            <FixButton step={step} error={result.error} />
          </div>
        )}

        {open && (
          <div className="px-4 pb-4">
            <div className="grid grid-cols-2 gap-3">
              {fields
                .filter((spec) => !spec.hidden?.(step.config))
                .map((spec) => (
                  <FieldInput
                    key={spec.name}
                    spec={spec}
                    config={step.config}
                    error={errorFor(spec.name)}
                    variables={availableVariables(steps.slice(0, index), triggerInput)}
                    laterSteps={steps.slice(index + 1)}
                    onChange={(value) => updateStep(step.id, { config: { ...step.config, [spec.name]: value } })}
                  />
                ))}
            </div>
            <div className="mt-4 flex items-end gap-1 border-t border-line pt-3">
              <div className="mr-auto w-40">
                <FieldInput
                  spec={{ name: 'key', label: 'Step key', kind: 'text' }}
                  config={{ key: step.key }}
                  error={errorFor('key')}
                  variables={[]}
                  laterSteps={[]}
                  onChange={(key) => updateStep(step.id, { key: `${key}` })}
                />
              </div>
              <button className="icon-btn" aria-label="Move up" title="Move up" disabled={index === 0} onClick={() => moveStep(step.id, -1)}>
                <ArrowUp className="size-4" />
              </button>
              <button
                className="icon-btn"
                aria-label="Move down"
                title="Move down"
                disabled={index === steps.length - 1}
                onClick={() => moveStep(step.id, 1)}
              >
                <ArrowDown className="size-4" />
              </button>
              <button className="icon-btn" aria-label="Delete step" title="Delete step" onClick={() => deleteStep(step.id)}>
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        )}

        {result?.output && (
          <p className="truncate border-t border-line px-4 py-2 font-mono text-xs whitespace-pre text-ok">
            {outcome?.(result.output, step.config) ??
              Object.entries(result.output)
                .filter(([, value]) => value !== null)
                .map(([field, value]) => `${field}: ${stringify(value)}`)
                .join('   ')}
          </p>
        )}
      </section>
    </li>
  )
}
