import type { Step } from '../engine/types'

/** A condition that can jump over at least one step. Indexes are positions in the step list. */
export interface Branch {
  from: number
  to: number
  /** 0 is drawn closest to the cards. Overlapping branches get separate lanes. */
  lane: number
}

export function findBranches(steps: Step[]): Branch[] {
  const branches: Branch[] = []
  const jumps = steps
    .map((step, from) => ({
      from,
      to: step.actionType === 'condition' ? steps.findIndex(({ key }) => `skip_to:${key}` === step.config.onFalse) : -1,
    }))
    .filter(({ from, to }) => to > from + 1)
    .sort((a, b) => a.to - a.from - (b.to - b.from)) // short ones first, so they sit inside longer ones

  for (const { from, to } of jumps) {
    const taken = branches.filter((other) => other.from < to && from < other.to).map(({ lane }) => lane)
    let lane = 0
    while (taken.includes(lane)) lane++
    branches.push({ from, to, lane })
  }
  return branches
}
