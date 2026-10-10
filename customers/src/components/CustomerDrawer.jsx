import { useMemo, useState } from 'react'
import {
  Avatar,
  EmptyState,
  Modal,
  addNote,
  badgeClass,
  createTask,
  customerDependents,
  customerStats,
  deleteCustomer,
  deleteNote,
  deleteTask,
  formatCurrency,
  formatDate,
  isPastDay,
  notify,
  relativeTime,
  toggleTask,
  useActivities,
  useDeals,
  useNotes,
  useTasks,
} from '@crm/core'

const TABS = ['Overview', 'Notes', 'Tasks', 'Activity']

export default function CustomerDrawer({ customer, onClose, onEdit, navigate }) {
  const [tab, setTab] = useState('Overview')
  const deals = useDeals()
  const notes = useNotes()
  const tasks = useTasks()
  const activities = useActivities()

  const myDeals = useMemo(() => deals.filter((d) => d.customerId === customer.id), [deals, customer.id])
  const myNotes = useMemo(() => notes.filter((n) => n.customerId === customer.id), [notes, customer.id])
  const myTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.customerId === customer.id)
        .sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
    [tasks, customer.id],
  )
  const myActivity = useMemo(() => {
    const ids = new Set([customer.id, ...myDeals.map((d) => d.id), ...myTasks.map((t) => t.id)])
    return activities.filter((a) => ids.has(a.entityId))
  }, [activities, customer.id, myDeals, myTasks])

  const stats = customerStats(customer.id, deals)
  const openTasks = myTasks.filter((t) => !t.done).length

  function handleDelete() {
    const dep = customerDependents(customer.id)
    const msg =
      `Delete "${customer.name}"?\n\nThis also removes ${dep.deals} deal(s), ${dep.tasks} task(s) ` +
      `and ${dep.notes} note(s). This cannot be undone.`
    if (!window.confirm(msg)) return
    deleteCustomer(customer.id)
    notify(`Customer "${customer.name}" deleted.`)
    onClose()
  }

  return (
    <Modal
      variant="drawer"
      title="Customer details"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete</button>
          <span className="toolbar-spacer" />
          <button type="button" className="btn" onClick={onEdit}>Edit</button>
        </>
      }
    >
      <div className="cu-drawer-head">
        <Avatar name={customer.name} size="lg" />
        <div className="cu-drawer-title">
          <h3>{customer.name}</h3>
          <span className={badgeClass(customer.status)}>{customer.status}</span>
        </div>
      </div>

      <dl className="cu-contact">
        <div><dt>Contact</dt><dd>{customer.contact || '—'}</dd></div>
        <div>
          <dt>Email</dt>
          <dd>{customer.email ? <a href={`mailto:${customer.email}`}>{customer.email}</a> : '—'}</dd>
        </div>
        <div><dt>Phone</dt><dd>{customer.phone || '—'}</dd></div>
        <div><dt>Owner</dt><dd>{customer.owner || '—'}</dd></div>
        <div><dt>Customer since</dt><dd>{formatDate(customer.createdAt)}</dd></div>
        <div>
          <dt>Tags</dt>
          <dd>{customer.tags?.length ? customer.tags.map((t) => <span key={t} className="tag">{t}</span>) : '—'}</dd>
        </div>
      </dl>

      <div className="cu-stats">
        <div className="cu-stat"><span>Open deals</span><strong>{stats.openDeals}</strong></div>
        <div className="cu-stat"><span>Pipeline</span><strong>{formatCurrency(stats.pipeline)}</strong></div>
        <div className="cu-stat"><span>Lifetime value</span><strong>{formatCurrency(stats.lifetimeValue)}</strong></div>
      </div>

      <div className="cu-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`cu-tab${tab === t ? ' active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t}
            {t === 'Notes' && myNotes.length > 0 && <span className="cu-tab-count">{myNotes.length}</span>}
            {t === 'Tasks' && openTasks > 0 && <span className="cu-tab-count">{openTasks}</span>}
          </button>
        ))}
      </div>

      {tab === 'Overview' && <DealsTab customer={customer} deals={myDeals} navigate={navigate} />}
      {tab === 'Notes' && <NotesTab customerId={customer.id} notes={myNotes} />}
      {tab === 'Tasks' && <TasksTab customerId={customer.id} tasks={myTasks} />}
      {tab === 'Activity' && <ActivityTab activities={myActivity} />}
    </Modal>
  )
}

function DealsTab({ customer, deals, navigate }) {
  return (
    <div>
      <div className="cu-section-head">
        <h4>Deals</h4>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/deals?new=1&customerId=${customer.id}`)}
        >
          New deal
        </button>
      </div>
      {deals.length === 0 ? (
        <EmptyState title="No deals yet">Create the first deal for {customer.name}.</EmptyState>
      ) : (
        <ul className="cu-list">
          {deals.map((d) => (
            <li key={d.id}>
              <button type="button" className="cu-list-button" onClick={() => navigate(`/deals?id=${d.id}`)}>
                <span className="cu-list-main">
                  <span>{d.title}</span>
                  <span className="muted small">
                    {d.closedAt ? `Closed ${formatDate(d.closedAt)}` : `Expected ${formatDate(d.expectedClose)}`}
                  </span>
                </span>
                <span className="cu-list-side">
                  <span className="num">{formatCurrency(d.value)}</span>
                  <span className={badgeClass(d.stage)}>{d.stage}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function NotesTab({ customerId, notes }) {
  const [text, setText] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    addNote(customerId, text)
    setText('')
    notify('Note added.')
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="cu-note-form">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a note… (Ctrl+Enter to save)"
          aria-label="New note"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit(e)
          }}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={!text.trim()}>Add note</button>
      </form>
      {notes.length === 0 ? (
        <EmptyState title="No notes">Capture call summaries, objections and next steps here.</EmptyState>
      ) : (
        <ul className="cu-list">
          {notes.map((n) => (
            <li key={n.id} className="cu-note">
              <p>{n.text}</p>
              <div className="cu-note-meta">
                <span className="muted small" title={formatDate(n.createdAt)}>{relativeTime(n.createdAt)}</span>
                <button type="button" className="btn-link text-danger" onClick={() => deleteNote(n.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TasksTab({ customerId, tasks }) {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim()) return
    createTask({ customerId, title, dueDate })
    setTitle('')
    setDueDate('')
    notify('Task added.')
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="cu-task-form">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New task…" aria-label="Task title" />
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" />
        <button type="submit" className="btn btn-primary btn-sm" disabled={!title.trim()}>Add</button>
      </form>
      {tasks.length === 0 ? (
        <EmptyState title="No tasks">Add follow-ups so nothing slips.</EmptyState>
      ) : (
        <ul className="cu-list">
          {tasks.map((t) => {
            const overdue = !t.done && isPastDay(t.dueDate)
            return (
              <li key={t.id} className={`cu-task${t.done ? ' done' : ''}${overdue ? ' overdue' : ''}`}>
                <label className="cu-task-label">
                  <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} />
                  <span>{t.title}</span>
                </label>
                <span className="cu-task-due small">
                  {t.dueDate ? (overdue ? `Overdue · ${formatDate(t.dueDate)}` : formatDate(t.dueDate)) : 'No due date'}
                </span>
                <button
                  type="button"
                  className="btn-link text-danger"
                  onClick={() => deleteTask(t.id)}
                  aria-label={`Delete task ${t.title}`}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function ActivityTab({ activities }) {
  if (activities.length === 0) return <EmptyState title="No activity yet" />
  return (
    <ul className="cu-timeline">
      {activities.map((a) => (
        <li key={a.id}>
          <span className="cu-timeline-dot" />
          <span>{a.text}</span>
          <span className="muted small" title={formatDate(a.createdAt)}>{relativeTime(a.createdAt)}</span>
        </li>
      ))}
    </ul>
  )
}
