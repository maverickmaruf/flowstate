import { SAMPLE_RECORDS, parseTriggerInput } from '../engine/trigger'
import type { Workflow } from '../engine/types'
import { updateWorkflow } from '../store'

const toText = (record: object) => JSON.stringify(record, null, 2)

export function TriggerCard({ workflow }: { workflow: Workflow }) {
  const { id, triggerType, triggerInput } = workflow
  const parsed = parseTriggerInput(triggerInput)
  const sample = SAMPLE_RECORDS.find(({ record }) => toText(record) === triggerInput)

  return (
    <section className="rounded-xl border border-line bg-panel p-4" aria-label="Trigger">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="trigger-type" className="mr-auto font-semibold">
          When this happens
        </label>
        <select
          id="trigger-type"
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
        spellCheck={false}
        readOnly={triggerType === 'sample_record'}
        className="input mt-3 block field-sizing-content max-h-60 resize-none font-mono text-[13px] leading-relaxed read-only:text-muted"
        value={triggerInput}
        onChange={(event) => updateWorkflow(id, { triggerInput: event.target.value })}
      />
      {!parsed.ok && (
        <p id="trigger-error" className="mt-1.5 text-bad">
          {parsed.message}
        </p>
      )}
    </section>
  )
}
