import { Check, Circle, LoaderCircle, Minus, SkipForward, X, type LucideIcon } from 'lucide-react'
import type { StepStatus } from '../engine/types'

const statuses: Record<StepStatus, { label: string; icon: LucideIcon; color: string }> = {
  pending: { label: 'Waiting', icon: Circle, color: 'text-muted' },
  running: { label: 'Running', icon: LoaderCircle, color: 'text-busy' },
  success: { label: 'Success', icon: Check, color: 'text-ok' },
  failed: { label: 'Failed', icon: X, color: 'text-bad' },
  skipped: { label: 'Skipped', icon: SkipForward, color: 'text-muted' },
  not_run: { label: 'Not run', icon: Minus, color: 'text-muted' },
}

export function StatusBadge({ status }: { status: StepStatus }) {
  const { label, icon: Icon, color } = statuses[status]
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${color}`}>
      <Icon aria-hidden className={`size-3.5 ${status === 'running' ? 'motion-safe:animate-spin' : ''}`} />
      {label}
    </span>
  )
}
