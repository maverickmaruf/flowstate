import { actions } from './actions'
import { closestMatch } from './closest'
import { findReferences, hasUnclosedVariable, toPath } from './resolver'
import { parseTriggerInput } from './trigger'
import type { Step, ValidationIssue, Workflow } from './types'

/** Keeps runs readable and saved data small. */
export const MAX_STEPS = 20
export const MAX_INPUT_LENGTH = 5000

export function sortSteps(steps: Step[]): Step[] {
  return [...steps].sort((a, b) => a.order - b.order)
}

/** Explains what is wrong with pointing at `key` from the step at `index`, if anything. */
function checkStepKey(key: string, index: number, steps: Step[], direction: 'earlier' | 'later'): string | null {
  const target = steps.findIndex((step) => step.key === key)
  if (target === -1) {
    const suggestion = closestMatch(key, steps.map((step) => step.key))
    return `there is no step called "${key}".${suggestion ? ` Did you mean "${suggestion}"?` : ''}`
  }
  if (direction === 'earlier' && target >= index) {
    return `"${key}" has not run yet at this point. A step can only read steps above it.`
  }
  if (direction === 'later' && target <= index) return `"${key}" is not below this step.`
  return null
}

function checkReference(path: string, index: number, steps: Step[]): string | null {
  const [root, key] = path.split('.')
  if (root === 'trigger') return null
  if (root === 'steps' && key) return checkStepKey(key, index, steps, 'earlier')
  return 'variables must start with trigger. or steps.<key>.'
}

function validateStep(step: Step, index: number, steps: Step[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const add = (message: string, field?: string) => issues.push({ stepId: step.id, field, message })

  if (!/^[a-zA-Z]\w*$/.test(step.key)) {
    add('Step key must start with a letter and use only letters, numbers and _.', 'key')
  } else if (steps.some((other) => other.id !== step.id && other.key === step.key)) {
    add(`Step key "${step.key}" is used more than once.`, 'key')
  }

  const parsed = actions[step.actionType].schema.safeParse(step.config)
  for (const issue of parsed.error?.issues ?? []) add(issue.message, issue.path.join('.'))

  // Once the config is valid, check exactly what a run would use.
  for (const [field, value] of Object.entries(parsed.data ?? step.config)) {
    if (typeof value !== 'string') continue
    if (hasUnclosedVariable(value)) add('A variable is missing its closing }}.', field)

    const isPath = step.actionType === 'condition' && field === 'path'
    const references = isPath ? [toPath(value)].filter(Boolean) : findReferences(value)
    for (const path of references) {
      const problem = checkReference(path, index, steps)
      if (problem) add(`{{${path}}}: ${problem}`, field)
    }
  }

  const { onFalse } = step.config
  if (step.actionType === 'condition' && typeof onFalse === 'string' && onFalse.startsWith('skip_to:')) {
    const problem = checkStepKey(onFalse.slice('skip_to:'.length), index, steps, 'later')
    if (problem) add(`Cannot skip ahead: ${problem}`, 'onFalse')
  }
  return issues
}

/** Everything that must be fixed before the workflow can run. Empty means it is ready. */
export function validateWorkflow(workflow: Workflow): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const steps = sortSteps(workflow.steps)

  if (workflow.name.trim() === '') issues.push({ field: 'name', message: 'Workflow name is required.' })
  if (steps.length === 0) issues.push({ field: 'steps', message: 'Add at least one step.' })
  if (steps.length > MAX_STEPS) {
    issues.push({ field: 'steps', message: `A workflow can have up to ${MAX_STEPS} steps. This one has ${steps.length}.` })
  }

  const trigger = parseTriggerInput(workflow.triggerInput)
  if (!trigger.ok) issues.push({ field: 'triggerInput', message: trigger.message })
  if (workflow.triggerInput.length > MAX_INPUT_LENGTH) {
    issues.push({ field: 'triggerInput', message: `Trigger input is limited to ${MAX_INPUT_LENGTH} characters.` })
  }

  return [...issues, ...steps.flatMap((step, index) => validateStep(step, index, steps))]
}
