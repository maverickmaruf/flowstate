import type { Data } from './types'

export const SAMPLE_RECORDS = [
  {
    id: 'note',
    label: 'New note',
    record: { title: '  buy oat milk  ', body: 'Two cartons, before Friday', author: 'Rafi' },
  },
  {
    id: 'ticket',
    label: 'New support ticket',
    record: { subject: 'cannot log in', customer: 'Nadia', priority: 'high', waitingHours: 5 },
  },
  {
    id: 'low-ticket',
    label: 'Low-priority ticket',
    record: { subject: 'typo on the pricing page', customer: 'Omar', priority: 'low', waitingHours: 1 },
  },
  {
    id: 'urgent-note',
    label: 'Urgent note',
    record: { title: 'URGENT client bug', body: 'Checkout page is down', author: 'Mina' },
  },
]

/** Text and numbers can be edited as plain fields. Anything nested needs the JSON editor. */
export function fitsForm(data: Data): boolean {
  const values = Object.values(data)
  return values.length > 0 && values.every((value) => typeof value === 'string' || typeof value === 'number')
}

/** Parses the trigger payload. Returns a readable error instead of throwing. */
export function parseTriggerInput(text: string): { ok: true; data: Data } | { ok: false; message: string } {
  try {
    const data: unknown = JSON.parse(text)
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      return { ok: false, message: 'Trigger input must be a JSON object, like {"title": "My note"}.' }
    }
    const unreachable = Object.keys(data).find((field) => /[.{}]|^\s|\s$/.test(field))
    if (unreachable !== undefined) {
      const rule = 'Names can\'t contain . { } or start or end with a space.'
      return { ok: false, message: `Rename the field "${unreachable}". ${rule}` }
    }
    return { ok: true, data: data as Data }
  } catch (error) {
    return { ok: false, message: `Trigger input is not valid JSON: ${(error as Error).message}` }
  }
}
