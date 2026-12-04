import { Inbox, MousePointerClick } from 'lucide-react'
import { stringify } from '../engine/resolver'
import { SAMPLE_RECORDS, parseTriggerInput } from '../engine/trigger'
import type { Workflow } from '../engine/types'
import { TRIGGER, updateWorkflow, useStore } from '../store'
import { StatusBadge } from './status'

const toText = (record: object) => JSON.stringify(record, null, 2)

interface Props {
  workflow: Workflow
  open: boolean
  /** True while the latest run still matches the workflow as edited. */
  hasRun: boolean
}

export function TriggerCard({ workflow, open, hasRun }: Props) {
  const { id, triggerType, triggerInput } = workflow
  const parsed = parseTriggerInput(triggerInput)
  const sample = SAMPLE_RECORDS.find(({ record }) => toText(record) === triggerInput)
  const Icon = triggerType === 'manual' ? MousePointerClick : Inbox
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
          <span className="font-semibold">{triggerType === 'manual' ? 'When I run it' : 'When a new record arrives'}</span>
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
            {triggerType === 'sample_record' && (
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
          </div>
          <textarea
            aria-label="Trigger input (JSON)"
            aria-invalid={!parsed.ok}
            aria-describedby={parsed.ok ? undefined : 'trigger-error'}
            rows={6}
            spellCheck={false}
            readOnly={triggerType === 'sample_record'}
            className="input block field-sizing-content max-h-60 resize-none font-mono text-[13px] leading-relaxed read-only:text-muted"
            value={triggerInput}
            onChange={(event) => updateWorkflow(id, { triggerInput: event.target.value })}
          />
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
