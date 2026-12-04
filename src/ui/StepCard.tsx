import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { actions } from '../engine/actions'
import { stringify } from '../engine/resolver'
import { parseTriggerInput } from '../engine/trigger'
import type { Step, StepResult, ValidationIssue } from '../engine/types'
import { deleteStep, moveStep, toggleStep, updateStep } from '../store'
import { actionForms } from './actionForms'
import { FieldInput } from './FieldInput'
import { StatusBadge } from './status'

interface Props {
  step: Step
  steps: Step[]
  triggerInput: string
  open: boolean
  issues: ValidationIssue[]
  /** Only passed while it still matches the step as edited. */
  result?: StepResult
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
  if (hasIssues || result?.status === 'failed') return 'border-bad'
  if (result?.status === 'running') return 'border-busy'
  if (result?.status === 'success') return 'border-ok/50'
  return 'border-line'
}

/** The wire into this card. It lights up once data has reached the step. */
function Connector({ result }: { result?: StepResult }) {
  return (
    <div aria-hidden className="relative mx-auto h-6 w-0.5 bg-line">
      <div
        className={`absolute inset-0 origin-top transition-transform duration-300 ${result?.status === 'failed' ? 'bg-bad' : 'bg-ok'} ${result?.input ? 'scale-y-100' : 'scale-y-0'}`}
      />
    </div>
  )
}

export function StepCard({ step, steps, triggerInput, open, issues, result }: Props) {
  const { icon: Icon, fields, summary } = actionForms[step.actionType]
  const index = steps.indexOf(step)
  const errorFor = (field: string) => issues.find((issue) => issue.field === field)?.message
  const passedOver = result?.status === 'skipped' || result?.status === 'not_run'

  return (
    <li>
      <Connector result={result} />
      <section
        aria-label={`Step ${index + 1}: ${step.key}`}
        className={`rounded-xl border bg-panel transition-colors duration-300 ${borderColor(result, issues.length > 0)} ${passedOver ? 'border-dashed' : ''}`}
      >
        <button
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left"
          aria-expanded={open}
          onClick={() => toggleStep(step.id)}
        >
          <Icon aria-hidden className="size-4.5 shrink-0 text-muted" />
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{actions[step.actionType].label}</span>
            <span className="ml-2 font-mono text-xs text-muted">{step.key}</span>
            {!open && (
              <span className="block truncate font-mono text-[13px] text-muted">
                {summary(step.config).trim() || 'Not set up yet'}
              </span>
            )}
          </span>
          {result && <StatusBadge status={result.status} />}
        </button>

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
            {Object.entries(result.output)
              .map(([field, value]) => `${field}: ${stringify(value)}`)
              .join('   ')}
          </p>
        )}
        {result?.error && <p className="border-t border-line px-4 py-2 text-bad">{result.error.message}</p>}
      </section>
    </li>
  )
}
