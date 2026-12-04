import { RotateCcw, Wand } from 'lucide-react'
import { applySuggestion } from '../engine/fix'
import type { Data, Step, StepError } from '../engine/types'
import { startRun, updateStep, useStore } from '../store'

interface Props {
  step?: Step
  error: StepError
  /** Input of the failed run. Offers a re-run in the same spot once the step is fixed. */
  rerunInput?: Data
}

export function FixButton({ step, error, rerunInput }: Props) {
  const isRunning = useStore((state) => state.isRunning)
  if (!step || !error.suggestion) return null
  const config = applySuggestion(step, error)

  if (config) {
    return (
      <button
        className={`mt-3 ${rerunInput ? 'btn-primary' : 'btn'}`}
        disabled={isRunning}
        onClick={() => updateStep(step.id, { config })}
      >
        <Wand aria-hidden className="size-4" /> Fix it
      </button>
    )
  }
  if (!rerunInput) return null
  return (
    <button className="btn-primary mt-3" disabled={isRunning} onClick={() => startRun(rerunInput)}>
      <RotateCcw aria-hidden className="size-4" /> Fixed, re-run
    </button>
  )
}
