import { useId, useRef } from 'react'
import type { Data, Step } from '../engine/types'
import { describeJump, type FieldSpec } from './actionForms'

interface Props {
  spec: FieldSpec
  config: Data
  error?: string
  /** Paths this step can read, e.g. "trigger.title". */
  variables: string[]
  laterSteps: Step[]
  onChange: (value: unknown) => void
}

export function FieldInput({ spec, config, error, variables, laterSteps, onChange }: Props) {
  const id = useId()
  const ref = useRef<HTMLTextAreaElement>(null)
  const value = `${config[spec.name] ?? ''}`
  const shared = { id, value, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined }
  const takesVariables = spec.kind === 'template' || spec.kind === 'path'

  function insert(path: string) {
    const input = ref.current
    if (!input) return
    if (spec.kind === 'path') onChange(path)
    else {
      input.setRangeText(`{{${path}}}`, input.selectionStart, input.selectionEnd, 'end')
      onChange(input.value)
    }
    input.focus()
  }

  function renderControl() {
    if (spec.kind === 'select' || spec.kind === 'onFalse') {
      const options: Record<string, string> =
        spec.kind === 'select'
          ? { ...spec.options }
          : {
              stop: describeJump('stop'),
              ...Object.fromEntries(
                laterSteps.map((step) => [`skip_to:${step.key}`, describeJump(`skip_to:${step.key}`)]),
              ),
            }
      // Keep showing a target that was renamed, moved or deleted, so the form never hides the real value.
      if (!(value in options)) options[value] = `${value.replace('skip_to:', '')} (not available)`
      return (
        <select {...shared} className="input" onChange={(event) => onChange(event.target.value)}>
          {Object.entries(options).map(([option, label]) => (
            <option key={option} value={option}>
              {label}
            </option>
          ))}
        </select>
      )
    }
    if (takesVariables) {
      return (
        <textarea
          {...shared}
          ref={ref}
          rows={1}
          spellCheck={false}
          placeholder={spec.placeholder}
          className="input field-sizing-content block resize-none font-mono text-[13px]"
          onChange={(event) => onChange(event.target.value)}
        />
      )
    }
    return (
      <input
        {...shared}
        type={spec.kind}
        placeholder={spec.placeholder}
        className="input"
        onChange={({ target }) =>
          onChange(spec.kind === 'text' ? target.value : target.value === '' ? undefined : Number(target.value))
        }
      />
    )
  }

  return (
    <div className={`group ${takesVariables && !spec.half ? 'col-span-full' : ''}`}>
      <label htmlFor={id} className="mb-1 block text-muted">
        {spec.label}
      </label>
      {renderControl()}
      {takesVariables && variables.length > 0 && (
        <div className="mt-1.5 hidden flex-wrap gap-1 group-focus-within:flex">
          {variables.map((path) => (
            <button
              key={path}
              type="button"
              className="rounded bg-data/12 px-1.5 py-0.5 font-mono text-xs text-data hover:bg-data/25"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => insert(path)}
            >
              {path}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-bad">
          {error}
        </p>
      )}
    </div>
  )
}
