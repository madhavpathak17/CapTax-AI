import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled application rendering error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--bg-primary)] px-6 text-center text-[var(--text-primary)]"
        >
          <h1 className="text-2xl font-semibold">This page could not be displayed.</h1>
          <p className="max-w-md text-sm text-[var(--text-secondary)]">
            Your data has not been changed. Reload the page to try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white dark:text-[#062116]"
          >
            Reload page
          </button>
        </main>
      )
    }

    return this.props.children
  }
}
