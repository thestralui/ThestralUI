'use client'

import { useRef, useState } from 'react'
import type { NativeSyntheticEvent } from 'react-native'
import { optionalNativeView } from './optionalNativeView'
import { WebViewFrame, type DocumentAction } from './WebViewFrame'
import {
  isWebAddress,
  type WebViewProps,
  type WebViewNavigationState,
} from './webViewTypes'

const Host = optionalNativeView(
  (globalThis as any).expo?.modules?.ThestralWebView,
  'ThestralWebView'
)

function Document({ source, ...props }: WebViewProps) {
  const view = useRef<{ navigate: (action: DocumentAction) => Promise<void> }>(null)
  const [state, setState] = useState<WebViewNavigationState>(() => ({
    status:
      Host && (source.html != null || isWebAddress(source.uri ?? ''))
        ? 'loading'
        : 'error',
    url: source.uri ?? 'about:blank',
    canGoBack: false,
    canGoForward: false,
  }))
  return (
    <WebViewFrame
      {...props}
      state={state}
      navigate={(action) => void view.current?.navigate(action)}
    >
      {Host && (
        <Host
          ref={view}
          style={{ flex: 1 }}
          source={source}
          documentTitle={props.title}
          onDocumentChange={({
            nativeEvent,
          }: NativeSyntheticEvent<WebViewNavigationState>) => setState(nativeEvent)}
        />
      )}
    </WebViewFrame>
  )
}

export function WebView(props: WebViewProps) {
  return (
    <Document
      key={
        props.source.html == null
          ? `uri:${props.source.uri}`
          : `html:${props.source.html}`
      }
      {...props}
    />
  )
}
