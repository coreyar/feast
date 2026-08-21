import React from 'react'

interface Props {
  children: React.ReactNode
  fallback: React.ReactNode
}

interface State {
  failed: boolean
}

/**
 * Stops one bad render from blanking the page.
 *
 * The menu document is public and world-writable, so a render can in principle
 * be handed something unexpected; `parseMenu` is the first line of defence and
 * this is the second.
 */
class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  render(): React.ReactNode {
    const { failed } = this.state
    const { children, fallback } = this.props
    return failed ? fallback : children
  }
}

export default ErrorBoundary
