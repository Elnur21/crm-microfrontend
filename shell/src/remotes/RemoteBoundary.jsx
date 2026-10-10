import { Component } from 'react'

/**
 * Catches render errors and failed remote loads so one broken micro-frontend
 * never takes down the shell. `resetKey` (the route) clears the error on navigation.
 */
export default class RemoteBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error(`[shell] remote "${this.props.name}" failed`, error, info?.componentStack)
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  retry = () => {
    this.props.onRetry?.()
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="card shell-remote-error" role="alert">
        <div className="shell-remote-error-icon">⚠</div>
        <h3>{this.props.label} is unavailable</h3>
        <p className="muted">
          The <code>{this.props.name}</code> micro-frontend could not be loaded. The rest of the app
          keeps working — try again in a moment.
        </p>
        <details className="small muted">
          <summary>Technical details</summary>
          <pre>{String(this.state.error?.message || this.state.error)}</pre>
        </details>
        <div className="shell-remote-error-actions">
          <button className="btn btn-primary" onClick={this.retry}>
            Retry
          </button>
          {/* Browsers cache failed module fetches, so a full reload is the reliable fallback. */}
          <button className="btn" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    )
  }
}
