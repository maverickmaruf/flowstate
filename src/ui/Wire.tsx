import { Plus } from 'lucide-react'
import type { Step, StepResult } from '../engine/types'
import type { Branch } from './branches'

interface Props {
  /** The wire leads into this step. */
  index: number
  steps: Step[]
  branches: Branch[]
  results: StepResult[]
  onInsert: () => void
}

const tookFalsePath = (result?: StepResult) => result?.output?.passed === false

/**
 * The connection into a step. Conditions show both ways out: "true" goes straight down and
 * "false" leaves to the left, passes the skipped cards and rejoins at its target.
 * The part a run actually followed lights up.
 */
export function Wire({ index, steps, branches, results, onInsert }: Props) {
  const before = steps[index - 1]
  const result = results[index]
  const reached = !!result?.input
  const leftHere = !reached && tookFalsePath(results[index - 1])

  let lit = 'top-0 h-0'
  if (reached) lit = results[index - 1]?.status === 'skipped' ? 'top-6 h-2' : 'top-0 h-8'
  else if (leftHere) lit = 'top-0 h-3'

  const isCondition = before?.actionType === 'condition'
  const stops = isCondition && before.config.onFalse === 'stop'
  const jumps = branches.some((branch) => branch.from === index - 1)
  const falseColor = leftHere ? 'text-ok' : 'text-muted'

  return (
    <>
      {branches
        .filter(({ from, to }) => from < index && index < to)
        .map(({ from, to, lane }) => {
          const offset = 12 + Math.min(lane, 2) * 9
          const line = tookFalsePath(results[from]) ? 'border-ok' : 'border-wire border-dashed'
          return (
            <div
              key={from}
              aria-hidden
              style={{ left: -offset, width: `calc(50% + ${offset}px)` }}
              className={`absolute -z-10 border-l-2 transition-colors duration-300 ${line} ${index === from + 1 ? 'top-3 rounded-tl-xl border-t-2' : 'top-0'} ${index === to - 1 ? '-bottom-6 rounded-bl-xl border-b-2' : 'bottom-0'}`}
            />
          )
        })}

      <div className="group/wire relative h-8 text-xs leading-4">
        <div aria-hidden className="absolute left-1/2 h-8 w-0.5 -translate-x-1/2 bg-wire" />
        {stops && (
          <div
            aria-hidden
            className={`absolute top-3 right-1/2 w-9 border-t-2 ${leftHere ? 'border-ok' : 'border-dashed border-wire'}`}
          />
        )}
        <div
          aria-hidden
          className={`absolute left-1/2 w-0.5 -translate-x-1/2 transition-[height] duration-300 ${lit} ${result?.status === 'failed' ? 'bg-bad' : 'bg-ok'}`}
        />
        {isCondition && (stops || jumps) && (
          <>
            <span className={`absolute top-1 right-1/2 mr-9 bg-ink px-1.5 ${falseColor}`}>
              {stops ? 'false, stop' : 'false'}
            </span>
            <span className={`absolute top-1 left-1/2 ml-5 ${results[index - 1]?.output?.passed ? 'text-ok' : 'text-muted'}`}>
              true
            </span>
          </>
        )}
        <button
          aria-label={`Insert a step before ${steps[index].key}`}
          title="Insert a step here"
          className="absolute top-1.5 left-1/2 grid size-5 -translate-x-1/2 place-items-center rounded-full border border-muted bg-ink text-text opacity-0 transition-opacity group-hover/wire:opacity-100 hover:bg-raised focus-visible:opacity-100 disabled:hidden pointer-coarse:opacity-100"
          onClick={onInsert}
        >
          <Plus className="size-3" />
        </button>
      </div>
    </>
  )
}
