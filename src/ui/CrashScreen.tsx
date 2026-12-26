import { Component, type ErrorInfo, type ReactNode } from 'react'
import type { SaveStore } from '../core/save/SaveStore'
import { downloadSave } from './settings/downloadSave'

interface Props {
  store: SaveStore
  onMenu: () => void
  children: ReactNode
}

/** Shown in place of a screen that has broken, so that there is always a way back. */
export class CrashScreen extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('A screen broke', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="screen" role="alert">
        <h2>Somebody’s knocked the board over</h2>
        <p className="prose">Something in the game went wrong. Everything up to your last move is safe.</p>
        <div className="choices">
          <button className="primary" autoFocus onClick={this.props.onMenu}>
            Back to the menu
          </button>
          <button onClick={() => window.location.reload()}>Load the page again</button>
          <button onClick={() => downloadSave(this.props.store)}>Save progress to a file</button>
        </div>
        <details>
          <summary>What went wrong</summary>
          <p className="dim">{error.message}</p>
        </details>
      </div>
    )
  }
}
