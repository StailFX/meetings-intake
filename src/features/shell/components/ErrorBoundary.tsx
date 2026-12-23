import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from './ErrorState'

type Props = {
  children: ReactNode
  /** Changing the key (e.g. the route) clears a caught error. */
  resetKey?: string
  title?: string
  onHome?: () => void
  onError?: () => void
  onRetry?: () => void
}

type State = { error: Error | null; attempt: number; resetKey?: string }

/**
 * Keeps a crash in a screen or remote section inside the stage: navigation
 * and the meetings list stay usable, and the section can be retried.
 */
export class ShellErrorBoundary extends Component<Props, State> {
  state: State = { error: null, attempt: 0, resetKey: this.props.resetKey }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey }
    return null
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[replica] section crashed', error, info.componentStack)
    this.props.onError?.()
  }

  private retry = () => {
    this.props.onRetry?.()
    this.setState((state) => ({ error: null, attempt: state.attempt + 1 }))
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorState
          title={`Раздел «${this.props.title ?? 'Реплика'}» не открылся`}
          message={this.props.onHome
            ? 'Произошла ошибка при отображении раздела. Попробуйте ещё раз или вернитесь к списку встреч.'
            : 'Произошла ошибка при загрузке раздела. Попробуйте ещё раз.'}
          onRetry={this.retry}
          onHome={this.props.onHome}
        />
      )
    }
    return <Fragment key={this.state.attempt}>{this.props.children}</Fragment>
  }
}
