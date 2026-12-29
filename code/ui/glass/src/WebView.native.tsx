'use client'

import { useMessages } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { renderDocument } from './nativeDocument'
import type { WebViewProps } from './webViewTypes'

const Host = nativeControlView('WebView')

export function WebView({
  source,
  height = 360,
  testID,
  title,
  labels,
  onNavigationStateChange,
  allowRemoteJavaScript,
}: WebViewProps) {
  const messages = useMessages()
  return renderDocument(
    Host,
    {
      source,
      testID,
      documentTitle: title,
      labels: {
        back: labels?.back ?? messages['reader.back'],
        forward: labels?.forward ?? messages['reader.forward'],
        retry: labels?.retry ?? messages['reader.retry'],
        error: labels?.error ?? messages['reader.error'],
        loading: labels?.loading ?? messages['reader.loading'],
      },
      allowRemoteJavaScript: source.html == null && allowRemoteJavaScript === true,
      onDocumentChange: (state) => onNavigationStateChange?.(state),
    },
    height
  )
}
