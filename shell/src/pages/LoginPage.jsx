import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { MOCK_USER } from '../constants/user'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(MOCK_USER.email)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to={location.state?.from ?? '/dashboard'} replace />
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Enter any email and password to continue — this is a mock login.')
      return
    }
    login(email.trim())
    navigate(location.state?.from ?? '/dashboard', { replace: true })
  }

  return (
    <div className="login-page">
      <form className="login-card card" onSubmit={handleSubmit}>
        <h1 className="shell-title">CRM</h1>
        <p className="login-subtitle">Sign in — any email/password works (mock auth).</p>

        {error && <p className="login-error">{error}</p>}

        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </label>

        <button type="submit" className="btn btn-primary login-submit">Sign in</button>
      </form>
    </div>
  )
}
