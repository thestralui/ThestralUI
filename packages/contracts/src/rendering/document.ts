// Web view embeds a browser frame or a native document host.
import type { ComponentType } from 'react'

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

export type DocumentHost = ComponentType<{
  source: WebViewSource
  documentTitle: string
  allowRemoteJavaScript: boolean
  labels: Record<'back' | 'forward' | 'retry' | 'error' | 'loading', string>
  testID?: string
  onDocumentChange(state: WebViewNavigationState): void
}>
