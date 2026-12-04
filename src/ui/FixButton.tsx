import { RotateCcw, Wand } from 'lucide-react'
import { applySuggestion } from '../engine/fix'
import type { Run, Step, StepError } from '../engine/types'
import { startRun, updateStep, useStore } from '../store'

interface Props {
  step?: Step
  error: StepError
  /** The failed run. Offers a re-run in the same spot once the step is fixed. */
  failedRun?: Run
}

export function FixButton({ step, error, failedRun }: Props) {
  const isRunning = useStore((state) => state.isRunning)
  if (!step || !error.suggestion) return null
  const config = applySuggestion(step, error)

  if (config) {
    return (
      <button
        className={`mt-3 ${failedRun ? 'btn-primary' : 'btn'}`}
        disabled={isRunning}
        onClick={() => updateStep(step.id, { config })}
      >
        <Wand aria-hidden className="size-4" /> Fix it
      </button>
    )
  }
  if (!failedRun) return null
  return (
    <button className="btn-primary mt-3" disabled={isRunning} onClick={() => startRun(failedRun)}>
      <RotateCcw aria-hidden className="size-4" /> Fixed, re-run
    </button>
  )
}
