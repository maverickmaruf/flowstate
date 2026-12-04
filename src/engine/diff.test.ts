import { expect, it } from 'vitest'
import { diffOutput } from './diff'

it('compares output with the latest earlier value of the same name', () => {
  const input = { trigger: { title: ' milk ' }, steps: { format: { title: 'Milk' } } }
  expect(diffOutput({ ...input, steps: {} }, { title: 'Milk' })).toEqual([
    { field: 'title', kind: 'changed', before: ' milk ', after: 'Milk' },
  ])
  expect(diffOutput(input, { title: 'Milk', priority: 'low' }).map((change) => change.kind)).toEqual(['same', 'added'])
})
