import { Link, useLocation } from 'react-router-dom'

export default function NotFoundPage() {
  const { pathname } = useLocation()
  return (
    <div className="card shell-remote-error">
      <div className="shell-remote-error-icon">404</div>
      <h3>Page not found</h3>
      <p className="muted">
        Nothing lives at <code>{pathname}</code>. Try <kbd>Ctrl</kbd> <kbd>K</kbd> to search.
      </p>
      <Link className="btn btn-primary" to="/dashboard">Back to dashboard</Link>
    </div>
  )
}
