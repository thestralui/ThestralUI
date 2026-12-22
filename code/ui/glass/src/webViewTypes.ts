import type { ReactNode } from 'react'

export type WebViewSource =
  | {
      html: string
      uri?: never
      /** Opt in for noninteractive text documents. Android can expose each rendered
       * block directly to assistive services when the entire page fits the reader. */
      accessibility?: 'staticText'
    }
  | { uri: string; html?: never; accessibility?: never }

export type WebViewNavigationState = {
  status: 'loading' | 'ready' | 'error'
  url: string
  canGoBack: boolean
  canGoForward: boolean
}

export type WebViewProps = {
  /** Accessible name for the document. */
  title: string
  /** Static HTML or an absolute HTTP(S) address. Document scripts are disabled. */
  source: WebViewSource
  /** Enable scripts only for remote native documents. */
  allowRemoteJavaScript?: boolean
  /**
   * Browser transport for same-origin pages when the browser withholds iframe HTTP status.
   * Return the original GET response and honor its cancellation signal. Omitting this
   * callback leaves HTTP loading to the browser's iframe.
   */
  loadDocument?: (uri: string, signal: AbortSignal) => Promise<Response>
  /** Total height of the reader, including any document navigation. */
  height?: number
  /** Visual placeholder while the reader loads. The loading label remains accessible. */
  loadingPlaceholder?: ReactNode
  testID?: string
  labels?: Partial<Record<'back' | 'forward' | 'retry' | 'error' | 'loading', string>>
  onNavigationStateChange?: (state: WebViewNavigationState) => void
}

export function isWebAddress(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
