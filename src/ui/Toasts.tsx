import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { dismissToast, undoDelete, useStore } from '../store'

const levels = {
  info: { icon: Info, color: 'text-data' },
  success: { icon: CircleCheck, color: 'text-ok' },
  warning: { icon: TriangleAlert, color: 'text-busy' },
  error: { icon: CircleAlert, color: 'text-bad' },
}

export function Toasts() {
  const toasts = useStore((state) => state.toasts)
  const undo = useStore((state) => state.undo)
  const isRunning = useStore((state) => state.isRunning)
  return (
    <div role="status" className="fixed right-4 bottom-4 z-10 w-80 max-w-[calc(100vw-2rem)] space-y-2">
      {toasts.map(({ id, data }) => {
        const { icon: Icon, color } = levels[data.level as keyof typeof levels]
        return (
          <div key={id} className="flex items-start gap-2.5 rounded-lg border border-line bg-raised p-3 shadow-lg shadow-black/40">
            <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${color}`} />
            <p className="min-w-0 flex-1 wrap-anywhere">{`${data.message}`}</p>
            <button aria-label="Dismiss" className="text-muted hover:text-text" onClick={() => dismissToast(id)}>
              <X className="size-4" />
            </button>
          </div>
        )
      })}
      {undo && (
        <div className="flex items-center gap-3 rounded-lg border border-line bg-raised p-3 shadow-lg shadow-black/40">
          <p className="min-w-0 flex-1 truncate">{undo.message}</p>
          <button className="btn" disabled={isRunning} onClick={undoDelete}>
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
