import { Inbox, MousePointerClick } from 'lucide-react'
import { useState } from 'react'
import { stringify } from '../engine/resolver'
import { SAMPLE_RECORDS, fitsForm, parseTriggerInput } from '../engine/trigger'
import type { Data, Workflow } from '../engine/types'
import { TRIGGER, updateWorkflow, useStore } from '../store'
import { StatusBadge } from './status'
import { TriggerForm } from './TriggerForm'

const toText = (record: object) => JSON.stringify(record, null, 2)

interface Props {
  workflow: Workflow
  open: boolean
  /** What the latest run received, while that run still matches the workflow as edited. */
  runInput?: Data
}

export function TriggerCard({ workflow, open, runInput }: Props) {
  const { id, triggerType, triggerInput } = workflow
  const parsed = parseTriggerInput(triggerInput)
  const [prefersJson, setPrefersJson] = useState(!parsed.ok)
  // A re-run can use older data than the data shown here.
  const hasRun = parsed.ok && JSON.stringify(parsed.data) === JSON.stringify(runInput)
  const isManual = triggerType === 'manual'
  const formData = parsed.ok && fitsForm(parsed.data) ? parsed.data : null
  const sample = SAMPLE_RECORDS.find(({ record }) => toText(record) === triggerInput)
  const Icon = isManual ? MousePointerClick : Inbox
  const border = !parsed.ok ? 'border-bad' : hasRun ? 'border-ok/50' : 'border-line'

  return (
    <section aria-label="Trigger" className={`rounded-xl border bg-panel transition-colors duration-300 ${border}`}>
      <button
        className="flex w-full items-center gap-3 rounded-xl p-3 text-left"
        aria-expanded={open}
        onClick={() => useStore.setState({ openStepId: open ? null : TRIGGER })}
      >
        <span className="icon-tile">
          <Icon aria-hidden className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-semibold">{isManual ? 'When I run it' : 'When a new record arrives'}</span>
          {!open && parsed.ok && (
            <span className="block truncate text-muted">
              {Object.entries(parsed.data)
                .map(([field, value]) => `${field}: ${stringify(value).trim()}`)
                .join(', ') || 'No data'}
            </span>
          )}
        </span>
        {hasRun && <StatusBadge status="success" />}
      </button>

      {open && (
        <div className="px-4 pb-4">
          <div className="mb-3 flex flex-wrap gap-2">
            <select
              aria-label="Trigger type"
              className="input w-auto"
              value={triggerType}
              onChange={(event) =>
                updateWorkflow(
                  id,
                  event.target.value === 'manual'
                    ? { triggerType: 'manual' }
                    : { triggerType: 'sample_record', triggerInput: toText((sample ?? SAMPLE_RECORDS[0]).record) },
                )
              }
            >
              <option value="manual">I run it manually</option>
              <option value="sample_record">A new record arrives (sample)</option>
            </select>
            {!isManual && (
              <select
                aria-label="Sample record"
                className="input w-auto"
                value={sample?.id ?? ''}
                onChange={(event) => {
                  const next = SAMPLE_RECORDS.find((option) => option.id === event.target.value)
                  if (next) updateWorkflow(id, { triggerInput: toText(next.record) })
                }}
              >
                {SAMPLE_RECORDS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
            {isManual && formData && (
              <button className="btn ml-auto" onClick={() => setPrefersJson(!prefersJson)}>
                {prefersJson ? 'Edit as form' : 'Edit as JSON'}
              </button>
            )}
          </div>
          {formData && !(isManual && prefersJson) ? (
            <TriggerForm
              data={formData}
              readOnly={!isManual}
              onChange={(data) => updateWorkflow(id, { triggerInput: toText(data) })}
            />
          ) : (
            <textarea
              aria-label="Trigger input (JSON)"
              aria-invalid={!parsed.ok}
              aria-describedby={parsed.ok ? undefined : 'trigger-error'}
              rows={6}
              spellCheck={false}
              readOnly={!isManual}
              className="input block field-sizing-content max-h-60 resize-none font-mono text-[13px] leading-relaxed read-only:text-muted"
              value={triggerInput}
              onChange={(event) => {
                setPrefersJson(true) // stay in this editor even when the text becomes valid again
                updateWorkflow(id, { triggerInput: event.target.value })
              }}
            />
          )}
          {isManual && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted">Try an example:</span>
              {SAMPLE_RECORDS.map(({ id: sampleId, label, record }) => (
                <button
                  key={sampleId}
                  className="rounded-md border border-line px-2 py-1 hover:bg-raised"
                  onClick={() => updateWorkflow(id, { triggerInput: toText(record) })}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!parsed.ok && (
        <p id="trigger-error" className="px-4 pb-3 text-bad">
          {parsed.message}
        </p>
      )}
    </section>
  )
}
