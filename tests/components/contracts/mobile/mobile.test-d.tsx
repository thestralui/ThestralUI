import { createRef, type ComponentProps } from 'react'
import { Input, TextArea } from '@thestralui/ui/components/forms/input/index'
import { Input as StyledInput, TextArea as StyledTextArea } from 'thestralui'
import { Input as DirectInput } from 'thestralui/input'
import {
  ScrollView,
  type ScrollViewRef,
} from '@thestralui/ui/components/layout/scroll-view/index'
import { useTab } from '@thestralui/ui/components/navigation/tabs/tabs.headless'
import { Pressable, type ScrollViewInstance, type TextInputProps } from 'react-native'

const scrollRef = createRef<ScrollViewRef>()
const nativeScrollRef: React.RefObject<ScrollViewInstance | null> = scrollRef
;<ScrollView
  ref={scrollRef}
  contentContainerStyle={{ padding: 12 }}
  onScroll={(event) => {
    const inset: number = event.nativeEvent.contentInset.bottom
    event.stopPropagation()
    return inset
  }}
/>
nativeScrollRef.current?.scrollToEnd()
;<Input
  onInput={(e) => e.target.value}
  onChange={(e) => {
    const type: 'change' = e.type
    return type
  }}
/>
;<TextArea rows={3} onInput={(event) => event.target.value} />
;<StyledInput size="lg" onInput={(event) => event.target.value} />
;<StyledTextArea size="sm" onInput={(event) => event.target.value} />
;<DirectInput onInput={(event) => event.target.value} />

type NativeInputProps = ComponentProps<typeof Input>
type ClipboardKey = `on${'Paste' | 'Copy' | 'Cut'}${'' | 'Capture'}`
type NativeHandler = (event: never) => unknown
type InvalidEventKeys<Handler extends NativeHandler> =
  | Extract<
      'currentTarget' | 'preventDefault' | 'stopPropagation',
      keyof Parameters<Handler>[0]
    >
  | (Parameters<Handler>[0] extends { target: infer Target }
      ? Extract<'id' | 'name', keyof Target>
      : 'target')
type InvalidFieldKeys<T extends { onChange?: NativeHandler; onInput?: NativeHandler }> =
  | Extract<ClipboardKey | 'inlist', keyof T>
  | InvalidEventKeys<NonNullable<T['onChange']>>
  | InvalidEventKeys<NonNullable<T['onInput']>>
type InvalidChildren<T extends { children?: unknown }> = symbol extends T['children']
  ? 'children'
  : never
type RejectKeys<T extends never> = T

export type InvalidMobileBindings = [
  RejectKeys<InvalidChildren<NativeInputProps>>,
  RejectKeys<InvalidChildren<ComponentProps<typeof TextArea>>>,
  RejectKeys<InvalidChildren<ComponentProps<typeof ScrollView>>>,
  RejectKeys<InvalidFieldKeys<NativeInputProps>>,
  RejectKeys<InvalidFieldKeys<ComponentProps<typeof TextArea>>>,
  RejectKeys<InvalidFieldKeys<ComponentProps<typeof StyledInput>>>,
  RejectKeys<InvalidFieldKeys<ComponentProps<typeof StyledTextArea>>>,
  RejectKeys<InvalidFieldKeys<ComponentProps<typeof DirectInput>>>,
]

export function usePressableTab() {
  const { tabProps } = useTab({ baseId: 'tabs', value: 'a', onChange() {} })
  return <Pressable {...tabProps} />
}

declare const handlers: Pick<
  TextInputProps,
  'onFocus' | 'onBlur' | 'onScroll' | 'onKeyPress'
>
;<Input
  onKeyPress={handlers.onKeyPress}
  onScroll={handlers.onScroll}
  onFocus={handlers.onFocus}
  onBlur={handlers.onBlur}
/>
;<TextArea onScroll={(event) => event.nativeEvent.contentOffset.y} />

import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { Collapsible } from '@thestralui/ui/components/data-display/collapsible/index'
;<Collapsible onLayout={(event) => event.nativeEvent.layout.width}>
  <Collapsible.Trigger onLayout={(event) => event.nativeEvent.layout.height}>
    {({ open }) => (open ? 'Close' : 'Open')}
  </Collapsible.Trigger>
</Collapsible>
;<Accordion.Trigger>{({ open }) => (open ? 'Hide' : 'Show')}</Accordion.Trigger>

import { createSwitch } from '@thestralui/ui/components/forms/switch/index'
import { styled, View } from 'thestralui/styling'
const BrandedSwitch = createSwitch({
  Frame: styled(View, {
    variants: { trackIntent: { danger: { opacity: 0.8 } } } as const,
  }),
  Thumb: styled(View, { variants: { dotIntent: { quiet: { opacity: 0.5 } } } as const }),
})
;<BrandedSwitch trackIntent="danger" checked>
  <BrandedSwitch.Thumb dotIntent="quiet" />
</BrandedSwitch>

import { createThestralUI } from 'thestralui'

createThestralUI({ settings: { design: 'native' } })
createThestralUI({ settings: { design: { android: 'same-style' } } })
createThestralUI({ settings: { design: { ios: 'native', android: 'same-style' } } })
// @ts-expect-error Only mobile platforms can select the app design.
createThestralUI({ settings: { design: { web: 'native' } } })
// @ts-expect-error A valid key must not conceal a typo in the other platform.
createThestralUI({ settings: { design: { ios: 'native', andriod: 'native' } } })
// @ts-expect-error The app-wide design is not a native prop.
createThestralUI({ settings: { design: true } })
// @ts-expect-error The shared design must name an existing look.
createThestralUI({ settings: { design: 'system' } })
// @ts-expect-error Per-platform values use the same two names.
createThestralUI({ settings: { design: { android: 'material' } } })

import * as GlassKit from 'thestralui/glass'
import * as System from 'thestralui/glass/native'
import * as Drawn from 'thestralui/glass/same-style'

Drawn.setupSameStyleGlass()
type GlassControls = keyof typeof Drawn & Capitalize<string>
type HasOverride<T extends { [K in GlassControls]: React.ElementType }> = {
  [K in GlassControls]: 'native' extends keyof ComponentProps<T[K]> ? never : K
}[GlassControls]
export type InvalidGlassBindings = [
  RejectKeys<HasOverride<typeof GlassKit>>,
  RejectKeys<Exclude<GlassControls, keyof typeof System>>,
]
;<GlassKit.Glass.Group native="ios">
  <GlassKit.Glass native={['android']}>
    <GlassKit.GlassButton title="Save" native={false} />
  </GlassKit.Glass>
</GlassKit.Glass.Group>
;<System.Glass.Group>
  <System.Glass>
    <System.GlassButton title="Save" />
  </System.Glass>
</System.Glass.Group>
