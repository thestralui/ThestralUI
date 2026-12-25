import { createRef, type ComponentProps } from 'react'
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
    return inset
  }}
/>
scrollRef.current?.scrollToEnd()
;<Input
  onInput={(e) => e.target.value}
  onChange={(e) => {
    const type: 'change' = e.type
    return type
  }}
/>
type NativeInputProps = ComponentProps<typeof Input>
type ChangePayload = Parameters<NonNullable<NativeInputProps['onChange']>>[0]
type RejectKeys<T extends never> = T

export type InvalidMobileBindings = [
  RejectKeys<Extract<'currentTarget', keyof ChangePayload>>,
  RejectKeys<Extract<'onPaste' | 'onCopy' | 'onCut', keyof NativeInputProps>>,
]

export function usePressableTab() {
  const { tabProps } = useTab({ baseId: 'tabs', value: 'a', onChange() {} })
  return <Pressable {...tabProps} />
}
