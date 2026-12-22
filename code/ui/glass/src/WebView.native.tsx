'use client'

import { useMessages } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import type { NativeSyntheticEvent } from 'react-native'
import type { WebViewProps, WebViewNavigationState } from './webViewTypes'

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
  return (
    <Host
      key={source.html == null ? 'uri:' + source.uri : 'html:' + source.html}
      testID={testID}
      identifier={testID}
      style={{ height, minWidth: 0, alignSelf: 'stretch' }}
      documentTitle={title}
      labels={{
        back: labels?.back ?? messages['reader.back'],
        forward: labels?.forward ?? messages['reader.forward'],
        retry: labels?.retry ?? messages['reader.retry'],
        error: labels?.error ?? messages['reader.error'],
        loading: labels?.loading ?? messages['reader.loading'],
      }}
      allowRemoteJavaScript={source.html == null && allowRemoteJavaScript === true}
      source={source}
      onDocumentChange={({ nativeEvent }: NativeSyntheticEvent<WebViewNavigationState>) =>
        onNavigationStateChange?.(nativeEvent)
      }
    />
  )
}
