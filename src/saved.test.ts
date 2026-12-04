import { expect, test } from 'vitest'
import { readSaved } from './saved'
import { noteToTask } from './templates'

const [a, b] = [noteToTask(), noteToTask()]
const saved = { workflows: [a, b], runs: [], outbox: [], selectedId: b.id }

test('restores what was saved', () => {
  expect(readSaved(saved, null)).toEqual(saved)
})

test('drops only the damaged parts', () => {
  expect(readSaved({ ...saved, workflows: [a, { ...b, steps: null }] }, null)).toMatchObject({
    workflows: [a],
    selectedId: a.id,
  })
  expect(readSaved({ ...saved, runs: [{ id: 'x', stepResults: null }], outbox: 'x' }, null)).toEqual(saved)
})

test('keeps the workflow this tab has open when another tab saves', () => {
  expect(readSaved(saved, a.id)?.selectedId).toBe(a.id)
})

test.each([undefined, null, 'text', {}, { workflows: 5 }])('ignores unusable data: %j', (data) => {
  expect(readSaved(data, null)).toBeNull()
})
