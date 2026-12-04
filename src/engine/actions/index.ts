import type { ActionType } from '../types'
import type { Action } from './action'
import { condition } from './condition'
import { createTask } from './createTask'
import { formatText } from './formatText'
import { notify } from './notify'
import { webhookSim } from './webhookSim'

export const actions: Record<ActionType, Action> = {
  format_text: formatText,
  condition,
  create_task: createTask,
  notify,
  webhook_sim: webhookSim,
}
