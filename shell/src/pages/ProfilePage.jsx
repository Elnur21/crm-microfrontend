import { useMemo, useState } from 'react'
import { Field, formatCurrency, notify, useDeals, wonRevenue, openDeals, pipelineValue } from '@crm/core'
import { useAuth } from '../auth/AuthContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const deals = useDeals()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? '' })
  const [errors, setErrors] = useState({})

  const mine = useMemo(() => deals.filter((d) => d.owner === user?.name), [deals, user?.name])
  const dirty = form.name !== user?.name || form.email !== user?.email || form.role !== user?.role

  function set(key) {
    return (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Name is required.'
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (Object.keys(next).length) return
    updateProfile({ name: form.name.trim(), email: form.email.trim(), role: form.role.trim() })
    notify('Profile saved')
  }

  return (
    <div>
      <h2>Profile</h2>
      <div className="card profile-card">
        <span className="avatar avatar-lg">{user?.initials}</span>
        <form onSubmit={handleSubmit} className="profile-form" noValidate>
          <Field label="Name" error={errors.name}>
            <input value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Role">
            <input value={form.role} onChange={set('role')} />
          </Field>
          <button type="submit" className="btn btn-primary" disabled={!dirty}>
            Save changes
          </button>
        </form>
      </div>

      <div className="ui-stat-grid profile-stats">
        <div className="card ui-stat">
          <div className="ui-stat-label">My open deals</div>
          <div className="ui-stat-value">{openDeals(mine).length}</div>
        </div>
        <div className="card ui-stat">
          <div className="ui-stat-label">My pipeline</div>
          <div className="ui-stat-value">{formatCurrency(pipelineValue(mine))}</div>
        </div>
        <div className="card ui-stat">
          <div className="ui-stat-label">My won revenue (all time)</div>
          <div className="ui-stat-value">{formatCurrency(wonRevenue(mine))}</div>
        </div>
      </div>
    </div>
  )
}
