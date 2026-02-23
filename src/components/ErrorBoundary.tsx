import { Component, type ReactNode } from 'react'
import { Button } from './ui/button'

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError = () => ({ hasError: true })

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-muted-foreground">Something went wrong.</p>
        <Button onClick={() => this.setState({ hasError: false })}>Try again</Button>
      </div>
    )
  }
}
