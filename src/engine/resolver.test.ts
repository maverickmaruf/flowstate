import { describe, expect, it } from 'vitest'
import { lookup, resolveTemplate, UnresolvedVariableError } from './resolver'
import type { RunContext } from './types'

const context: RunContext = {
  trigger: { name: 'Ada', tags: ['x', 'y'], address: { city: 'Dhaka' }, count: 0, none: null },
  steps: { format: { title: 'Buy Milk' } },
}

function errorFor(path: string) {
  try {
    lookup(path, context)
  } catch (error) {
    if (error instanceof UnresolvedVariableError) return error.detail
  }
  throw new Error(`expected ${path} to be unresolved`)
}

describe('resolveTemplate', () => {
  it.each([
    ['Hi {{trigger.name}}: {{steps.format.title}}', 'Hi Ada: Buy Milk'],
    ['{{ trigger.address.city }}', 'Dhaka'],
    ['{{trigger.tags.1}}', 'y'],
    ['{{trigger.count}}', '0'],
    ['[{{trigger.none}}]', '[]'],
    ['{{trigger.address}}', '{"city":"Dhaka"}'],
    ['{"a":{"b":"{{trigger.name}}"}}', '{"a":{"b":"Ada"}}'],
    ['no variables', 'no variables'],
  ])('%s -> %s', (template, expected) => {
    expect(resolveTemplate(template, context)).toBe(expected)
  })

  it('does not expand variables or $ patterns that arrive inside user data', () => {
    const hostile = { trigger: { a: '{{trigger.b}} $& $1', b: 'secret' }, steps: {} }
    expect(resolveTemplate('{{trigger.a}}', hostile)).toBe('{{trigger.b}} $& $1')
  })
})

describe('unresolved variables', () => {
  it('names the path, lists available keys and suggests the fix', () => {
    const detail = errorFor('steps.format.titel')
    expect(detail).toMatchObject({
      path: 'steps.format.titel',
      availableKeys: ['title'],
      suggestion: 'steps.format.title',
    })
    expect(detail.message).toContain('Did you mean {{steps.format.title}}?')
  })

  it('makes no suggestion when nothing is close', () => {
    expect(errorFor('trigger.zzzzzz').suggestion).toBeUndefined()
  })

  it.each(['trigger.constructor', 'trigger.__proto__', 'trigger.name.length'])('cannot reach %s', (path) => {
    expect(errorFor(path).path).toBe(path)
  })
})
