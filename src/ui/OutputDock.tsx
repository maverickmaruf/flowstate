import type { ReactNode } from 'react'
import type { ActionType } from '../engine/types'
import type { OutboxItem } from '../saved'
import { clearOutbox, toggleDone, useStore } from '../store'

const dueDate = (date: unknown) =>
  date ? `due ${new Date(`${date}T00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'no due date'

function Task({ item }: { item: OutboxItem }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" className="mt-0.5 size-4 accent-ok" checked={item.done} onChange={() => toggleDone(item.id)} />
      <span className="min-w-0 wrap-anywhere">
        <span className={item.done ? 'text-muted line-through' : 'font-medium'}>{`${item.data.title}`}</span>
        <span className="block text-xs text-muted">
          {`${item.data.priority}`} priority, {dueDate(item.data.dueDate)}
        </span>
      </span>
    </label>
  )
}

function Notification({ item }: { item: OutboxItem }) {
  return (
    <p className="wrap-anywhere">
      {`${item.data.message}`}
      <span className="block text-xs text-muted">
        {new Date(item.ts).toLocaleTimeString()}, {item.workflowName}
      </span>
    </p>
  )
}

function WebhookRequest({ item }: { item: OutboxItem }) {
  return (
    <div className="font-mono text-xs wrap-anywhere">
      <span className="font-sans font-medium text-busy">Simulated, not sent</span>
      <p className="mt-1">
        {`${item.data.method}`} {`${item.data.url}`}
      </p>
      {!!item.data.body && <pre className="mt-1 whitespace-pre-wrap text-muted">{`${item.data.body}`}</pre>}
    </div>
  )
}

const tabs: { type: ActionType; label: string; empty: string; render: (item: OutboxItem) => ReactNode }[] = [
  {
    type: 'create_task',
    label: 'Task Board',
    empty: 'Tasks created by your workflows appear here.',
    render: (item) => <Task item={item} />,
  },
  {
    type: 'notify',
    label: 'Notifications',
    empty: 'Messages shown by your workflows are kept here.',
    render: (item) => <Notification item={item} />,
  },
  {
    type: 'webhook_sim',
    label: 'Simulated webhooks',
    empty: 'Requests your workflows would send appear here. Nothing leaves your browser.',
    render: (item) => <WebhookRequest item={item} />,
  },
]

export function OutputDock() {
  const outbox = useStore((state) => state.outbox)
  const openTab = useStore((state) => state.openTab)
  const tab = tabs.find(({ type }) => type === openTab) ?? tabs[0]
  const items = outbox.filter((item) => item.actionType === tab.type)

  return (
    <section aria-label="Results" className="shrink-0 border-t border-line bg-panel lg:h-44 lg:overflow-y-auto">
      <div className="sticky top-0 flex flex-wrap gap-1 bg-panel px-4 pt-2 pb-2">
        {tabs.map(({ type, label }) => (
          <button
            key={type}
            aria-pressed={type === tab.type}
            className="rounded-md px-2.5 py-1.5 text-muted hover:text-text aria-pressed:bg-raised aria-pressed:text-text"
            onClick={() => useStore.setState({ openTab: type })}
          >
            {label} <span className="tabular-nums">{outbox.filter((item) => item.actionType === type).length}</span>
          </button>
        ))}
        {items.length > 0 && (
          <button className="ml-auto px-2.5 text-muted hover:text-text" onClick={() => clearOutbox(tab.type)}>
            Clear
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="px-6.5 py-2 text-muted">{tab.empty}</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-2 px-4 pb-4">
          {items.map((item) => (
            <li key={item.id} className="rounded-lg border border-line bg-ink p-3">
              {tab.render(item)}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
