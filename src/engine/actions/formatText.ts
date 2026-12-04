import { z } from '../zod'
import { defineAction, requiredText } from './action'

const transforms = {
  upper: (text: string) => text.toUpperCase(),
  lower: (text: string) => text.toLowerCase(),
  trim: (text: string) => text.trim(),
  title: (text: string) =>
    text
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .replace(/(^|\s)\p{L}/gu, (start) => start.toUpperCase()),
  slug: (text: string) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, ''),
}

export const formatText = defineAction({
  label: 'Format text',
  schema: z.object({
    template: requiredText('Text'),
    transform: z.enum(['upper', 'lower', 'title', 'trim', 'slug'], 'Choose a transform'),
    outputField: z
      .string('Output field is required')
      .regex(/^[a-zA-Z]\w*$/, 'Output field must start with a letter and use only letters, numbers and _'),
  }),
  run: ({ template, transform, outputField }) => ({
    output: { [outputField]: transforms[transform](template) },
  }),
})
