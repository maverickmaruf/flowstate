import { ChevronRight, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { actions } from '../engine/actions'
import { diffOutput } from '../engine/diff'
import type { LogEntry, Run, StepResult, Workflow } from '../engine/types'
import { startRun, useStore } from '../store'
import { FixButton } from './FixButton'
import { JsonView } from './JsonView'
import { StatusBadge } from './status'

const time = (iso: string) => new Date(iso).toLocaleTimeString()
const seconds = (from: string, to: string) => `${((Date.parse(to) - Date.parse(from)) / 1000).toFixed(2)}s`
const duration = (ms: number) => (ms < 1 ? '<1 ms' : `${Math.round(ms)} ms`)

function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group/section border-t border-line py-3">
      <summary className="flex items-center gap-1.5 font-semibold">
        <ChevronRight aria-hidden className="size-4 text-muted transition-transform group-open/section:rotate-90" />
        {title}
      </summary>
      <div className="mt-2.5">{children}</div>
    </details>
  )
}

/** One mark per run, oldest on the left. Failed runs also get a different shape, not just a colour. */
function History({ runs, viewed }: { runs: Run[]; viewed: Run }) {
  return (
    <div role="group" aria-label="Run history" className="mt-3 flex gap-1">
      {runs.toReversed().map((run) => (
        <button
          key={run.id}
          aria-pressed={run.id === viewed.id}
          aria-label={`Run at ${time(run.startedAt)}, ${run.status}`}
          title={`${time(run.startedAt)}: ${run.status}`}
          className="flex h-7 max-w-5 flex-1 items-end rounded-sm p-0.5 aria-pressed:bg-line"
          onClick={() => useStore.setState({ viewedRunId: run.id, inspectedStepId: null })}
        >
          <span
            className={`block w-full rounded-xs ${{ success: 'h-full bg-ok', stopped: 'h-3/4 bg-muted', failed: 'h-1/2 bg-bad', running: 'h-full bg-busy' }[run.status]}`}
          />
        </button>
      ))}
    </div>
  )
}

function Changes({ result }: { result: StepResult }) {
  return (
    <dl className="space-y-2">
      {diffOutput(result).map(({ field, kind, before, after }) => (
        <div key={field} className="grid grid-cols-[7rem_1fr] gap-3 font-mono text-xs">
          <dt className="wrap-anywhere">
            {field}
            <span className="block font-sans text-muted">
              {{ added: 'added', changed: 'changed', same: 'passed along' }[kind]}
            </span>
          </dt>
          <dd className="whitespace-pre-wrap wrap-anywhere">
            {kind === 'changed' && <del className="block text-bad decoration-bad/50">{JSON.stringify(before)}</del>}
            <span className={kind === 'same' ? 'text-muted' : 'text-ok'}>{JSON.stringify(after)}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function StepDetail({ result, run, workflow }: { result: StepResult; run: Run; workflow: Workflow }) {
  if (!result.input) {
    const reason = {
      skipped: 'A condition skipped this step, so it has no data.',
      not_run: 'An earlier step failed, so this one never started.',
    }[result.status as string]
    return <p className="border-t border-line py-4 text-muted">{reason ?? 'This step has not started yet.'}</p>
  }
  return (
    <>
      {result.error && (
        <div className="mb-4 rounded-lg border border-bad bg-bad/8 p-3">
          <p className="font-semibold text-bad">“{result.stepKey}” failed</p>
          <p className="mt-1 wrap-anywhere">{result.error.message}</p>
          <FixButton
            step={workflow.steps.find((step) => step.id === result.stepId)}
            error={result.error}
            failedRun={run}
          />
        </div>
      )}
      {result.output && (
        <>
          <Section title="What changed" open>
            <Changes result={result} />
          </Section>
          <Section title="Output">
            <JsonView value={result.output} />
          </Section>
        </>
      )}
      <Section title="Input" open={!!result.error}>
        <JsonView value={result.input} />
      </Section>
      {result.resolvedConfig && (
        <Section title="Settings with values filled in">
          <JsonView value={result.resolvedConfig} />
        </Section>
      )}
    </>
  )
}

const logColors: Record<LogEntry['level'], string> = {
  info: 'text-muted',
  success: 'text-ok',
  warn: 'text-busy',
  error: 'text-bad',
}

function Log({ entries }: { entries: LogEntry[] }) {
  return (
    <ol className="space-y-1 font-mono text-xs">
      {entries.map((entry, i) => (
        <li key={i} className="flex gap-3">
          <time className="shrink-0 text-muted">{seconds(entries[0].ts, entry.ts)}</time>
          <span className={`wrap-anywhere ${logColors[entry.level]}`}>{entry.message}</span>
        </li>
      ))}
    </ol>
  )
}

export function RunInspector({ workflow }: { workflow: Workflow }) {
  const { runs: allRuns, viewedRunId, inspectedStepId, isRunning, editedSinceRun } = useStore()
  const runs = allRuns.filter((run) => run.workflowId === workflow.id)
  const run = runs.find((other) => other.id === viewedRunId) ?? runs[0]

  if (!run) {
    return (
      <div className="p-6">
        <h2 className="text-base font-semibold">Run Inspector</h2>
        <p className="mt-2 max-w-xs text-muted">
          Run this workflow to see what each step received, what it changed and where anything went wrong.
        </p>
      </div>
    )
  }

  const inspected =
    run.stepResults.find((result) => result.stepId === inspectedStepId) ??
    run.stepResults.findLast((result) => result.input) ??
    run.stepResults[0]

  return (
    <div className="p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3 max-sm:flex-wrap">
        <div>
          <h2 className="text-base font-semibold">Run Inspector</h2>
          <p role="status" className="mt-0.5 flex items-center gap-2 whitespace-nowrap text-muted">
            <StatusBadge status={run.status} /> {time(run.startedAt)}
          </p>
          {editedSinceRun && run === runs[0] && <p className="mt-0.5">Edited since this run</p>}
        </div>
        <button className="btn" disabled={isRunning || !workflow.enabled} onClick={() => startRun(run)}>
          <RotateCcw aria-hidden className="size-4" /> Re-run with same input
        </button>
      </div>
      <History runs={runs} viewed={run} />

      <ol aria-label="Steps in this run" className="my-4 space-y-0.5">
        {run.stepResults.map((result) => (
          <li key={result.stepId}>
            <button
              aria-pressed={result === inspected}
              className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left hover:bg-raised/60 aria-pressed:bg-raised"
              onClick={() => useStore.setState({ inspectedStepId: result.stepId })}
            >
              <span className="min-w-0 flex-1 truncate">
                {actions[result.actionType].label}
                <span className="ml-2 font-mono text-xs text-muted">{result.stepKey}</span>
              </span>
              {result.output && <span className="text-xs text-muted">{duration(result.durationMs)}</span>}
              <StatusBadge status={result.status} />
            </button>
          </li>
        ))}
      </ol>

      {/* Keyed so each section opens in its default state when the step or its status changes. */}
      <StepDetail key={`${run.id} ${inspected.stepId} ${inspected.status}`} result={inspected} run={run} workflow={workflow} />
      <Section title="Full log">
        <Log entries={run.logs} />
      </Section>
    </div>
  )
}
