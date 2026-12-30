import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import {
  ScrollView,
  type ScrollViewRef,
  type WebScrollEvent,
} from '@thestralui/ui/components/layout/scroll-view/index'
import { createRef } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const host = document.body.appendChild(document.createElement('main'))
const root = createRoot(host)
const ref = createRef<ScrollViewRef>()
export const sizes: [number, number][] = []
export const events: WebScrollEvent[] = []
export const node = () => ref.current!

export interface Settings {
  enabled?: boolean
  rows?: number
  rtl?: boolean
  paging?: boolean
  sticky?: boolean
  refresh?: boolean
  horizontalIndicator?: boolean
  verticalIndicator?: boolean
  border?: boolean
}

export function render({
  enabled = true,
  rows = 12,
  rtl = false,
  paging = false,
  sticky = false,
  refresh = false,
  horizontalIndicator,
  verticalIndicator,
  border,
}: Settings = {}) {
  const children = Array.from({ length: rows }, (_, index) => (
    <div
      key={index}
      id={'row-' + index}
      style={{
        height: 40,
        width: rtl ? 120 : 180,
        flexShrink: 0,
        color: '#122541',
        background: index % 2 ? '#cedae7' : '#edf2f7',
      }}
    >
      Item {index + 1}
    </div>
  ))
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <ScrollView
          ref={ref}
          id="scroll"
          horizontal={rtl}
          scrollEnabled={enabled}
          pagingEnabled={paging}
          stickyHeaderIndices={sticky ? [0] : undefined}
          showsHorizontalScrollIndicator={horizontalIndicator}
          showsVerticalScrollIndicator={verticalIndicator}
          refreshControl={refresh ? <View id="refresh">Refreshing</View> : undefined}
          style={{
            height: 100,
            width: 180,
            flexGrow: 0,
            direction: rtl ? 'rtl' : 'ltr',
            ...(border && { borderStyle: 'solid', borderWidth: 4 }),
          }}
          onContentSizeChange={(width, height) => sizes.push([width, height])}
          onScroll={(event) => events.push(event)}
        >
          {sticky ? [null, false, ...children] : children}
        </ScrollView>
      </ThestralUIProvider>
    )
  )
}

export function nextLayout() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}
