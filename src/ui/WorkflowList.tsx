import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Workflow } from '../engine/types'
import { addWorkflow, deleteWorkflow, duplicateWorkflow, selectWorkflow, updateWorkflow, useStore } from '../store'

/** The name is edited in the builder, so "rename" just takes you there. */
function focusName() {
  setTimeout(() => document.querySelector<HTMLInputElement>('#workflow-name')?.select())
}

function WorkflowItem({ workflow, selected }: { workflow: Workflow; selected: boolean }) {
  const name = workflow.name || 'Unnamed workflow'
  return (
    <li className={`rounded-lg ${selected ? 'bg-raised' : 'hover:bg-panel'}`}>
      <div className="flex items-center gap-2 pr-2.5">
        <button
          className={`min-w-0 flex-1 truncate px-2.5 py-2 text-left ${workflow.enabled ? '' : 'text-muted'}`}
          aria-current={selected}
          onClick={() => selectWorkflow(workflow.id)}
        >
          {name}
        </button>
        <button
          role="switch"
          aria-checked={workflow.enabled}
          aria-label={`${name} enabled`}
          title={workflow.enabled ? 'Enabled' : 'Disabled'}
          className="h-4 w-7 shrink-0 rounded-full bg-line p-0.5 transition-colors aria-checked:bg-muted"
          onClick={() => updateWorkflow(workflow.id, { enabled: !workflow.enabled })}
        >
          <span className={`block size-3 rounded-full bg-text transition-transform ${workflow.enabled ? 'translate-x-3' : ''}`} />
        </button>
      </div>
      {selected && (
        <div className="flex px-1 pb-1.5">
          <button className="icon-btn" title="Rename" aria-label={`Rename ${name}`} onClick={focusName}>
            <Pencil className="size-3.5" />
          </button>
          <button
            className="icon-btn"
            title="Duplicate"
            aria-label={`Duplicate ${name}`}
            onClick={() => duplicateWorkflow(workflow)}
          >
            <Copy className="size-3.5" />
          </button>
          <button
            className="icon-btn"
            title="Delete"
            aria-label={`Delete ${name}`}
            onClick={() => {
              if (confirm(`Delete "${name}" and its run history?`)) deleteWorkflow(workflow.id)
            }}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      )}
    </li>
  )
}

export function WorkflowList() {
  const workflows = useStore((state) => state.workflows)
  const selectedId = useStore((state) => state.selectedId)
  const isRunning = useStore((state) => state.isRunning)

  return (
    <fieldset disabled={isRunning} className="min-w-0 p-4">
      <h1 className="mb-4 px-2.5 text-lg font-semibold tracking-tight">FlowState</h1>
      <ul className="space-y-0.5">
        {workflows.map((workflow) => (
          <WorkflowItem key={workflow.id} workflow={workflow} selected={workflow.id === selectedId} />
        ))}
      </ul>
      <button
        className="btn mt-3 w-full"
        onClick={() => {
          addWorkflow()
          focusName()
        }}
      >
        <Plus className="size-4" /> New workflow
      </button>
    </fieldset>
  )
}
