import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'

export default function ProfilePage() {
  const { user } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [role, setRole] = useState(user?.role ?? '')
  const [saved, setSaved] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <h2>Profile</h2>
      <div className="card profile-card">
        <span className="avatar avatar-lg">{user?.initials}</span>
        <form onSubmit={handleSubmit} className="profile-form">
          <label className="field">
            <span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>Email</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>Role</span>
            <input value={role} onChange={(e) => setRole(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary">Save changes</button>
          {saved && <span className="save-confirm">Saved (not persisted — mock data only)</span>}
        </form>
      </div>
    </div>
  )
}
