import { z } from '../zod'
import { lookup, stringify, toPath, UnresolvedVariableError } from '../resolver'
import type { RunContext } from '../types'
import { defineAction, requiredText } from './action'

const OPS = ['equals', 'not_equals', 'contains', 'gt', 'lt', 'is_empty'] as const

function toNumber(value: unknown): number {
  const text = stringify(value).trim()
  const number = Number(text)
  if (text === '' || Number.isNaN(number)) throw new Error(`Cannot compare "${text}" as a number.`)
  return number
}

function compare(actual: unknown, op: (typeof OPS)[number], expected: string): boolean {
  switch (op) {
    case 'equals':
      return stringify(actual) === expected
    case 'not_equals':
      return stringify(actual) !== expected
    case 'contains': {
      const wanted = expected.toLowerCase()
      return Array.isArray(actual)
        ? actual.some((item) => stringify(item).toLowerCase() === wanted)
        : stringify(actual).toLowerCase().includes(wanted)
    }
    case 'gt':
      return toNumber(actual) > toNumber(expected)
    case 'lt':
      return toNumber(actual) < toNumber(expected)
    case 'is_empty':
      return Array.isArray(actual) ? actual.length === 0 : stringify(actual).trim() === ''
  }
}

/** A missing field counts as empty for "is_empty"; for every other check it is an error. */
function read(path: string, op: string, context: RunContext): unknown {
  try {
    return lookup(path, context)
  } catch (error) {
    if (op === 'is_empty' && error instanceof UnresolvedVariableError) return null
    throw error
  }
}

export const condition = defineAction({
  label: 'Condition',
  schema: z
    .object({
      path: requiredText('Field to check')
        .transform(toPath)
        .refine((path) => !/[{}]/.test(path), 'Choose a single field, such as trigger.title'),
      op: z.enum(OPS, 'Choose a comparison'),
      value: z.string().default(''),
      onFalse: z
        .string()
        .regex(/^(stop|skip_to:.+)$/, 'Choose what happens when the condition is false')
        .default('stop'),
    })
    .refine((config) => config.op === 'is_empty' || config.value !== '', {
      path: ['value'],
      message: 'Value to compare with is required',
    })
    // "is_empty" hides the value in the form, so anything left in it must not matter.
    .transform((config) => (config.op === 'is_empty' ? { ...config, value: '' } : config)),
  run: ({ path, op, value, onFalse }, { context }) => {
    const actual = read(path, op, context)
    const passed = compare(actual, op, value)
    const output = { passed, actual, op, expected: op === 'is_empty' ? null : value }
    if (passed) return { output }
    return {
      output,
      next:
        onFalse === 'stop' ? { type: 'stop' } : { type: 'skip_to', stepKey: onFalse.slice('skip_to:'.length) },
    }
  },
})
