import { useEffect } from 'react'
import { getSelected, startRun, syncFromOtherTab, useStore } from './store'
import { Builder } from './ui/Builder'
import { OutputDock } from './ui/OutputDock'
import { RunInspector } from './ui/RunInspector'
import { Toasts } from './ui/Toasts'
import { WorkflowList } from './ui/WorkflowList'

export default function App() {
  const workflow = useStore(getSelected)
  const saveFailed = useStore((state) => state.saveFailed)

  useEffect(() => {
    const runOnShortcut = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.repeat) return
      event.preventDefault()
      void startRun()
    }
    window.addEventListener('keydown', runOnShortcut)
    window.addEventListener('storage', syncFromOtherTab)
    return () => {
      window.removeEventListener('keydown', runOnShortcut)
      window.removeEventListener('storage', syncFromOtherTab)
    }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {saveFailed && (
        <p role="alert" className="bg-bad px-4 py-2 text-center font-medium text-ink">
          Your browser storage is full or blocked, so changes will be lost when you close this page.
        </p>
      )}
      <div className="grid min-h-0 flex-1 lg:grid-cols-[15.5rem_minmax(0,1fr)_minmax(24rem,32%)]">
        <nav aria-label="Workflows" className="border-line max-lg:border-b lg:overflow-y-auto lg:border-r">
          <WorkflowList />
        </nav>
        {workflow ? (
          <>
            <main className="flex min-h-0 min-w-0 flex-col">
              <div className="min-h-0 flex-1 scroll-pt-28 lg:overflow-y-auto">
                <Builder key={workflow.id} workflow={workflow} />
              </div>
              <OutputDock />
            </main>
            <aside aria-label="Run Inspector" className="min-w-0 border-line bg-panel max-lg:border-t lg:overflow-y-auto lg:border-l">
              <RunInspector workflow={workflow} />
            </aside>
          </>
        ) : (
          <main className="grid place-items-center p-8 text-muted lg:col-span-2">Create a workflow to get started.</main>
        )}
      </div>
      <Toasts />
    </div>
  )
}
