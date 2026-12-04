import { Component, type ReactNode } from 'react'
import { useStore } from '../store'

/** Shown instead of a blank page if something unexpected breaks, such as damaged saved data. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-muted">
          Reload the page to continue. If this keeps happening, start fresh. That deletes every workflow and run saved in
          this browser.
        </p>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={() => location.reload()}>
            Reload
          </button>
          <button
            className="btn"
            onClick={() => {
              useStore.persist.clearStorage()
              location.reload()
            }}
          >
            Delete saved data and start fresh
          </button>
        </div>
      </main>
    )
  }
}
