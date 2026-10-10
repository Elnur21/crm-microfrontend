import { useState } from 'react'
import {
  CUSTOMER_STATUSES,
  Field,
  Modal,
  OWNERS,
  createCustomer,
  notify,
  updateCustomer,
  validateCustomer,
} from '@crm/core'

const EMPTY = { name: '', contact: '', email: '', phone: '', status: 'Lead', owner: OWNERS[0], tags: '' }

export default function CustomerForm({ customer, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    customer ? { ...EMPTY, ...customer, tags: (customer.tags ?? []).join(', ') } : EMPTY,
  )
  const [errors, setErrors] = useState({})
  const isEdit = Boolean(customer)

  function set(key) {
    return (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const found = validateCustomer({ ...form, id: customer?.id })
    setErrors(found)
    if (Object.keys(found).length) return
    const { id, createdAt, updatedAt, ...data } = form
    const saved = isEdit ? updateCustomer(customer.id, data) : createCustomer(data)
    notify(isEdit ? `Saved "${saved.name}".` : `Customer "${saved.name}" created.`)
    if (onSaved) onSaved(saved)
    else onClose()
  }

  return (
    <Modal
      title={isEdit ? `Edit ${customer.name}` : 'New customer'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" form="cu-customer-form" className="btn btn-primary">
            {isEdit ? 'Save changes' : 'Create customer'}
          </button>
        </>
      }
    >
      <form id="cu-customer-form" onSubmit={handleSubmit} noValidate>
        <Field label="Company name *" error={errors.name}>
          <input value={form.name} onChange={set('name')} />
        </Field>
        <div className="ui-form-row">
          <Field label="Contact person">
            <input value={form.contact} onChange={set('contact')} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} />
          </Field>
        </div>
        <div className="ui-form-row">
          <Field label="Phone">
            <input value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={set('status')}>
              {CUSTOMER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="ui-form-row">
          <Field label="Owner">
            <select value={form.owner} onChange={set('owner')}>
              {OWNERS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Tags" hint="Comma separated, e.g. enterprise, priority">
            <input value={form.tags} onChange={set('tags')} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
