import { useState } from 'react'
import {
  Avatar,
  DEAL_STAGES,
  OPEN_STAGES,
  STAGE_KEYS,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  isPastDay,
  moveDeal,
  notify,
  sum,
} from '@crm/core'

export function moveWithToast(deal, stage) {
  if (!deal || deal.stage === stage) return
  moveDeal(deal.id, stage)
  if (stage === 'Won') notify(`"${deal.title}" won 🎉`)
  else if (stage === 'Lost') notify(`"${deal.title}" marked as lost`, 'info')
  else notify(`Moved "${deal.title}" to ${stage}`)
}

const CLOSED_PREVIEW = 5

export default function DealBoard({ deals, customerMap, hideClosed, onOpen }) {
  const [dragOver, setDragOver] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  const [expanded, setExpanded] = useState({})
  const stages = hideClosed ? DEAL_STAGES.filter((s) => OPEN_STAGES.includes(s.key)) : DEAL_STAGES

  function handleDrop(e, stage) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain')
    setDragOver(null)
    setDraggingId(null)
    moveWithToast(deals.find((d) => d.id === id), stage)
  }

  return (
    <div className="dl-board">
      {stages.map(({ key: stage, probability }) => {
        const list = deals.filter((d) => d.stage === stage)
        // Closed columns grow forever, so show only the most recently closed deals.
        const isClosed = !OPEN_STAGES.includes(stage)
        const visible =
          isClosed && !expanded[stage]
            ? [...list].sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? '')).slice(0, CLOSED_PREVIEW)
            : list
        return (
          <section
            key={stage}
            className={`dl-column${dragOver === stage ? ' dl-column-over' : ''}`}
            aria-label={`${stage} column`}
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (dragOver !== stage) setDragOver(stage)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null)
            }}
            onDrop={(e) => handleDrop(e, stage)}
          >
            <header className="dl-column-header">
              <div className="dl-column-title">
                <span className={`dl-dot dl-dot-${stage.toLowerCase()}`} />
                {stage}
                <span className="dl-count">{list.length}</span>
              </div>
              <div className="dl-column-meta">
                {formatCompactCurrency(sum(list, (d) => d.value))}
                <span className="muted"> · {Math.round(probability * 100)}%</span>
              </div>
            </header>

            <div className="dl-column-body">
              {list.length === 0 && <div className="dl-column-empty">Drop deals here</div>}
              {visible.map((d) => (
                <DealCard
                  key={d.id}
                  deal={d}
                  customer={customerMap[d.customerId]}
                  dragging={draggingId === d.id}
                  onOpen={() => onOpen(d.id)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', d.id)
                    e.dataTransfer.effectAllowed = 'move'
                    setDraggingId(d.id)
                  }}
                  onDragEnd={() => {
                    setDraggingId(null)
                    setDragOver(null)
                  }}
                />
              ))}
              {isClosed && list.length > CLOSED_PREVIEW && (
                <button
                  type="button"
                  className="btn-link dl-column-more"
                  onClick={() => setExpanded((prev) => ({ ...prev, [stage]: !prev[stage] }))}
                >
                  {expanded[stage] ? "Show recent only" : `Show all ${list.length}`}
                </button>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function DealCard({ deal, customer, dragging, onOpen, onDragStart, onDragEnd }) {
  const open = OPEN_STAGES.includes(deal.stage)
  const overdue = open && isPastDay(deal.expectedClose)
  const nextStage = open ? STAGE_KEYS[STAGE_KEYS.indexOf(deal.stage) + 1] : null

  return (
    <article
      className={`dl-card${dragging ? ' dl-card-dragging' : ''}`}
      draggable
      tabIndex={0}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onOpen()
        }
      }}
      aria-label={`${deal.title}, ${formatCurrency(deal.value)}`}
    >
      <div className="dl-card-title">{deal.title}</div>
      <div className="dl-card-customer muted small">{customer?.name ?? 'Unknown customer'}</div>
      <div className="dl-card-row">
        <strong className="dl-card-value">{formatCurrency(deal.value)}</strong>
        {deal.owner && (
          <span title={deal.owner}>
            <Avatar name={deal.owner} />
          </span>
        )}
      </div>
      <div className="dl-card-row small">
        <span className={overdue ? 'text-danger' : 'muted'}>
          {overdue ? 'Overdue · ' : ''}
          {deal.expectedClose ? formatDate(deal.expectedClose) : 'No close date'}
        </span>
      </div>
      <div className="dl-card-actions" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <select
          className="dl-card-stage"
          value={deal.stage}
          onChange={(e) => moveWithToast(deal, e.target.value)}
          aria-label={`Stage for ${deal.title}`}
        >
          {STAGE_KEYS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {nextStage && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => moveWithToast(deal, nextStage)}
            title={`Advance to ${nextStage}`}
            aria-label={`Advance ${deal.title} to ${nextStage}`}
          >
            →
          </button>
        )}
      </div>
    </article>
  )
}
