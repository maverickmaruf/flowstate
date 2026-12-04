import { X } from 'lucide-react'
import { actions } from '../engine/actions'
import { ACTION_TYPES, type ActionType } from '../engine/types'
import { actionForms } from './actionForms'

interface Props {
  title: string
  onPick: (type: ActionType) => void
  onCancel?: () => void
}

export function StepPalette({ title, onPick, onCancel }: Props) {
  return (
    <section aria-label={title} className="rounded-xl border border-dashed border-line bg-ink p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-semibold">{title}</p>
        {onCancel && (
          <button className="icon-btn -my-1" aria-label="Cancel" onClick={onCancel}>
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(5.75rem,1fr))] gap-2">
        {ACTION_TYPES.map((type) => {
          const { icon: Icon, hint } = actionForms[type]
          return (
            <button key={type} className="btn flex-col justify-start py-2.5 leading-tight whitespace-normal" title={hint} onClick={() => onPick(type)}>
              <Icon aria-hidden className="size-4.5 text-muted" />
              {actions[type].label}
            </button>
          )
        })}
      </div>
    </section>
  )
}
