'use client'

import type { ComponentProps, ComponentType } from 'react'
import type {
  DocumentHost,
  WebViewNavigationState,
} from '@thestralui/contracts/rendering/document'

export function renderDocument(
  Host: ComponentType<Record<string, unknown>>,
  { source, testID, onDocumentChange, ...props }: ComponentProps<DocumentHost>,
  height: number
) {
  return (
    <Host
      key={source.html == null ? 'uri:' + source.uri : 'html:' + source.html}
      testID={testID}
      identifier={testID}
      style={{ height, minWidth: 0, alignSelf: 'stretch' }}
      {...props}
      source={source}
      onDocumentChange={({ nativeEvent }: { nativeEvent: WebViewNavigationState }) =>
        onDocumentChange(nativeEvent)
      }
    />
  )
}
