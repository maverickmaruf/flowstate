import { z } from 'zod'
import { assertNotBlank, defineAction, requiredText } from './action'

export const createTask = defineAction({
  label: 'Create task',
  schema: z.object({
    title: requiredText('Task title'),
    priority: z.enum(['low', 'medium', 'high'], 'Choose a priority').default('medium'),
    dueInDays: z.number('Due in days must be a number').int().min(0).max(3650).optional(),
  }),
  run: ({ title, priority, dueInDays }, { now }) => {
    assertNotBlank(title, 'Task title')
    let dueDate: string | null = null
    if (dueInDays !== undefined) {
      const due = new Date(now)
      due.setDate(due.getDate() + dueInDays)
      dueDate = due.toLocaleDateString('en-CA') // YYYY-MM-DD in the user's timezone
    }
    return { output: { title, priority, dueDate } }
  },
})
