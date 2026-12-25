import { createRef } from 'react'
import { Anchor, Surface, Tabs, Dialog as StyledDialog } from 'thestralui'
import {
  ThestralUIProvider,
  Slot,
  createTokens,
  type ThestralUIElement,
} from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { focusFocusable, useFocusable } from '@thestralui/focusable'
import { Image } from '@thestralui/image'
import { Menu } from '@thestralui/menu'
import { Input } from '@thestralui/input'
import { Popover } from '@thestralui/popover'
import { Sheet } from '@thestralui/sheet'
import { Spacer } from '@thestralui/spacer'
import { Spinner } from '@thestralui/spinner'
import { useSwitch } from '@thestralui/switch-headless'
import { SizableText, Paragraph } from '@thestralui/text'
import { Tooltip, TooltipGroup } from '@thestralui/tooltip'

const host = createRef<ThestralUIElement>()
const wrongHost = createRef<{ unrelated: string }>()
;<Surface ref={host} />
// @ts-expect-error a surface ref must accept the stack host
;<Surface ref={wrongHost} />
;<Anchor href="/guide" hrefLang="en" referrerPolicy="origin" download type="text/plain" />
;<Tabs.Frame />
;<Slot onPress={() => {}} accessibilityLabel="Add" style={{ opacity: 0.5 }}>
  <button />
</Slot>
;<Image style={{ tintColor: 'red', resizeMode: 'cover', overlayColor: 'black' }} />
;<Menu.ItemImage source={{ uri: 'file:///icon.png' }} ios={{ lazy: true }} />
;<Menu.RadioItem value="x" hidden>
  Choice
</Menu.RadioItem>
;<Input onCopy={() => {}} onPaste={() => {}} onCut={() => {}} />
;<Spacer size={true} />
;<Spinner>
  <span>Fetching</span>
</Spinner>
;<SizableText
  onLayout={(e) => e.nativeEvent.layout.width}
  onTextLayout={(e) => e.nativeEvent.lines}
/>
;<Paragraph
  onLayout={(e) => e.nativeEvent.layout.height}
  onTextLayout={(e) => e.nativeEvent.lines}
/>
;<TooltipGroup />
// @ts-expect-error the dialog root owns no host
;<Dialog ref={host} />
// @ts-expect-error the styled root has the same hostless contract
;<StyledDialog ref={host} />
// @ts-expect-error the tooltip root owns no host
;<Tooltip ref={host} />
// @ts-expect-error the provider needs an initialized configuration
;<ThestralUIProvider />
// @ts-expect-error arbitrary scroll disabling is not a sheet option
;<Sheet handleDisableScroll />
// @ts-expect-error popover content does not support freezing
;<Popover.Content freezeContentsWhenHidden />

function useControlBindings() {
  focusFocusable('search', true)
  useFocusable({ props: {}, ref: () => {} })
  const buttonRef = createRef<HTMLButtonElement>()
  const result = useSwitch({}, [false, () => {}], buttonRef)
  return <button ref={result.switchRef} />
}

const tokens = createTokens({
  size: { sm: '2rem', md: 16 },
  space: { 1: '10%' },
  custom: { x: 1, y: 'y' },
})
const relative: string = tokens.size.sm.val
const absolute: number = tokens.size.md.val
const gap: string = tokens.space['1'].val
const custom: number = tokens.custom.x.val
