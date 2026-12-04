import { z } from '../zod'
import { assertNotBlank, defineAction, requiredText } from './action'

export const notify = defineAction({
  label: 'Show notification',
  schema: z.object({
    message: requiredText('Message'),
    level: z.enum(['info', 'success', 'warning', 'error'], 'Choose a level').default('info'),
  }),
  run: ({ message, level }) => {
    assertNotBlank(message, 'Message')
    return { output: { message, level } }
  },
})
