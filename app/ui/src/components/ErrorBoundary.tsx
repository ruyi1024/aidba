import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) return this.props.fallback
      return (
        <div
          style={{
            padding: 24,
            margin: 20,
            background: '#1e293b',
            color: '#f1f5f9',
            borderRadius: 8,
            fontFamily: 'monospace',
            fontSize: 13,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 8, color: '#ef4444' }}>
            渲染错误
          </div>
          <div style={{ marginBottom: 8 }}>{this.state.error.message}</div>
          <pre style={{ overflow: 'auto', fontSize: 11, whiteSpace: 'pre-wrap' }}>
            {this.state.error.stack}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}
