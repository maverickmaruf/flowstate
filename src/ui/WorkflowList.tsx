import { Copy, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import type { Workflow } from '../engine/types'
import { addWorkflow, deleteWorkflow, duplicateWorkflow, selectWorkflow, updateWorkflow, useStore } from '../store'
import { templates } from '../templates'
import { exportWorkflow, importWorkflow } from '../transfer'

const examples = templates.map((create) => ({ create, ...create() }))

function download(workflow: Workflow) {
  const url = URL.createObjectURL(new Blob([exportWorkflow(workflow)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${workflow.name.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-') || 'workflow'}.json`
  link.click()
  URL.revokeObjectURL(url)
}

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
            title="Export as JSON"
            aria-label={`Export ${name} as JSON`}
            onClick={() => download(workflow)}
          >
            <Download className="size-3.5" />
          </button>
          <button
            className="icon-btn"
            title="Delete"
            aria-label={`Delete ${name}`}
            onClick={() => deleteWorkflow(workflow.id)}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      )}
    </li>
  )
}

function ImportButton() {
  const [errors, setErrors] = useState<string[]>([])

  async function importFile(file: File) {
    const result = importWorkflow(await file.text())
    setErrors(result.ok ? [] : result.errors)
    if (result.ok) addWorkflow(result.workflow)
  }

  return (
    <>
      <label className="btn mt-2 w-full cursor-pointer hover:bg-raised has-disabled:opacity-50 focus-within:outline-2 focus-within:outline-offset-2">
        <Upload aria-hidden className="size-4" /> Import JSON
        <input
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={({ target }) => {
            if (target.files?.[0]) void importFile(target.files[0])
            target.value = '' // so choosing the same file again still triggers an import
          }}
        />
      </label>
      {errors.length > 0 && (
        <div role="alert" className="mt-2 px-1 text-bad">
          <p className="font-semibold">Could not import this file</p>
          <ul className="mt-1 space-y-1 wrap-anywhere">
            {errors.slice(0, 4).map((error) => (
              <li key={error}>{error}</li>
            ))}
            {errors.length > 4 && <li>and {errors.length - 4} more</li>}
          </ul>
        </div>
      )}
    </>
  )
}

export function WorkflowList() {
  const workflows = useStore((state) => state.workflows)
  const selectedId = useStore((state) => state.selectedId)
  const isRunning = useStore((state) => state.isRunning)

  return (
    <fieldset disabled={isRunning} className="min-w-0 p-4">
      <h1 className="mb-4 flex items-center gap-2 px-2.5 text-lg font-semibold tracking-tight">
        <img src="/favicon.svg" alt="" className="size-6 rounded-md ring-1 ring-line" />
        FlowState
      </h1>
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
      <ImportButton />

      <h2 className="mt-6 mb-1 px-2.5 text-muted">Start from a template</h2>
      <ul>
        {examples.map(({ create, name, description }) => (
          <li key={name}>
            <button
              className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-panel"
              title={description}
              onClick={() => addWorkflow(create())}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-6 px-2.5 text-xs text-muted">
        Saved only in this browser. Don't enter passwords or other secrets.
      </p>
    </fieldset>
  )
}
