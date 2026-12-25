import { createRef } from 'react'
import { Input } from '@thestralui/input'
import { ScrollView } from '@thestralui/scroll-view'
import { useTab } from '@thestralui/tabs-headless'
import { Pressable, type ScrollViewInstance } from 'react-native'

const scrollRef = createRef<ScrollViewInstance>()
;<ScrollView
  ref={scrollRef}
  contentContainerStyle={{ padding: 12 }}
  onScroll={(event) => {
    const inset: number = event.nativeEvent.contentInset.bottom
    event.stopPropagation()
  }}
/>
scrollRef.current?.scrollToEnd()
;<Input
  onInput={(e) => e.target.value}
  onChange={(e) => {
    const type: 'change' = e.type
    // @ts-expect-error native change payloads have no DOM currentTarget
    e.currentTarget
  }}
/>
// @ts-expect-error native editors offer no browser clipboard events
;<Input onPaste={() => {}} />
// @ts-expect-error native editors offer no browser clipboard events
;<Input onCopy={() => {}} />
// @ts-expect-error native editors offer no browser clipboard events
;<Input onCut={() => {}} />

function usePressableTab() {
  const { tabProps } = useTab({ baseId: 'tabs', value: 'a', onChange() {} })
  return <Pressable {...tabProps} />
}
