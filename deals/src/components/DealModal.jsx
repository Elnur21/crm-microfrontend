import { useState } from 'react'
import {
  EmptyState,
  Field,
  Modal,
  STAGE_KEYS,
  STAGE_PROBABILITY,
  createDeal,
  deleteDeal,
  formatDate,
  formatPercent,
  isoDay,
  notify,
  updateDeal,
  validateDeal,
} from '@crm/core'

export default function DealModal({ deal, defaultCustomerId, customers, owners, navigate, onClose }) {
  const isEdit = Boolean(deal)
  const [form, setForm] = useState(() =>
    deal
      ? {
          title: deal.title,
          customerId: deal.customerId,
          value: String(deal.value),
          stage: deal.stage,
          expectedClose: deal.expectedClose ?? '',
          owner: deal.owner ?? '',
        }
      : {
          title: '',
          customerId: customers.some((c) => c.id === defaultCustomerId) ? defaultCustomerId : '',
          value: '',
          stage: 'Qualified',
          expectedClose: isoDay(30),
          owner: customers.find((c) => c.id === defaultCustomerId)?.owner ?? '',
        },
  )
  const [errors, setErrors] = useState({})

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((f) => {
      const next = { ...f, [key]: value }
      // Default the owner to the customer's account owner when picking a customer.
      if (key === 'customerId' && !f.owner) next.owner = customers.find((c) => c.id === value)?.owner ?? ''
      return next
    })
    if (errors[key]) setErrors((errs) => ({ ...errs, [key]: undefined }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const found = validateDeal(form)
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    const payload = { ...form, expectedClose: form.expectedClose || null }
    if (isEdit) {
      updateDeal(deal.id, payload)
      notify(`Saved "${form.title.trim()}"`)
    } else {
      createDeal(payload)
      notify(`Created "${form.title.trim()}"`)
    }
    onClose()
  }

  function handleDelete() {
    if (!window.confirm(`Delete deal "${deal.title}"? This cannot be undone.`)) return
    deleteDeal(deal.id)
    notify(`Deleted "${deal.title}"`, 'info')
    onClose()
  }

  if (!isEdit && customers.length === 0) {
    return (
      <Modal title="New deal" onClose={onClose}>
        <EmptyState
          title="No customers yet"
          action={
            <button
              className="btn btn-primary"
              onClick={() => {
                onClose()
                navigate('/customers?new=1')
              }}
            >
              Add a customer
            </button>
          }
        >
          Every deal belongs to a customer. Create one first.
        </EmptyState>
      </Modal>
    )
  }

  return (
    <Modal
      title={isEdit ? 'Edit deal' : 'New deal'}
      onClose={onClose}
      footer={
        <>
          {isEdit && (
            <button type="button" className="btn btn-danger dl-modal-delete" onClick={handleDelete}>
              Delete
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="dl-deal-form" className="btn btn-primary">
            {isEdit ? 'Save changes' : 'Create deal'}
          </button>
        </>
      }
    >
      <form id="dl-deal-form" onSubmit={handleSubmit} noValidate>
        <Field label="Title" error={errors.title}>
          <input value={form.title} onChange={set('title')} placeholder="e.g. Acme Corp - Renewal" />
        </Field>
        <Field label="Customer" error={errors.customerId}>
          <select value={form.customerId} onChange={set('customerId')}>
            <option value="">Select a customer…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <div className="ui-form-row">
          <Field label="Value (USD)" error={errors.value}>
            <input type="number" min="0" step="100" inputMode="numeric" value={form.value} onChange={set('value')} />
          </Field>
          <Field label="Stage" error={errors.stage} hint={`Win probability ${formatPercent(STAGE_PROBABILITY[form.stage])}`}>
            <select value={form.stage} onChange={set('stage')}>
              {STAGE_KEYS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="ui-form-row">
          <Field label="Expected close">
            <input type="date" value={form.expectedClose} onChange={set('expectedClose')} />
          </Field>
          <Field label="Owner">
            <select value={form.owner} onChange={set('owner')}>
              <option value="">Unassigned</option>
              {owners.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </Field>
        </div>
        {isEdit && (
          <p className="muted small dl-modal-meta">
            Created {formatDate(deal.createdAt)}
            {deal.closedAt && ` · Closed ${formatDate(deal.closedAt)}`}
          </p>
        )}
      </form>
    </Modal>
  )
}
