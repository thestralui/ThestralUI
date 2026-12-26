import { createRef, type ComponentProps } from 'react'
import {
  AlertDialog,
  Anchor,
  Surface,
  Tabs,
  Dialog as StyledDialog,
  Popover as StyledPopover,
  Select as StyledSelect,
  TextArea as StyledTextArea,
} from 'thestralui'
import {
  ThestralUIProvider,
  Slot,
  View,
  createTokens,
  px,
  type ThestralUIElement,
} from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Dismissable } from '@thestralui/dismissable'
import { focusFocusable, useFocusable } from '@thestralui/focusable'
import { Image } from '@thestralui/image'
import { Menu } from '@thestralui/menu'
import { Input, TextArea } from '@thestralui/input'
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
;<View render="a" rel="noreferrer" download="guide.txt" />
;<View render="a" download />
;<Dismissable
  onPointerDownCapture={(event) => event.pointerId}
  onFocusCapture={(event) => event.relatedTarget}
  onBlurCapture={(event) => event.currentTarget.contains(event.relatedTarget)}
/>
;<Dialog.Content
  onFocusCapture={(event: React.FocusEvent<HTMLElement>) => event.relatedTarget}
/>
;<Popover.Content
  onBlurCapture={(event: React.FocusEvent<HTMLElement>) => event.relatedTarget}
/>
declare const frameFocus: Pick<
  ComponentProps<typeof View>,
  'onFocusCapture' | 'onBlurCapture'
>
;<Dialog.Content {...frameFocus} />
;<Popover.Content {...frameFocus} />
;<StyledSelect.Content loop focusOnIdle={100} noFocus={false} forceUnmount={false} />
// Each compound component must retain the controller signature through the
// public package entry, including the event detail types used for cancellation.
for (const Controller of [
  StyledDialog.FocusScope,
  StyledPopover.FocusScope,
  StyledSelect.FocusScope,
]) {
  ;<Controller
    enabled
    loop
    trapped
    noFocus={false}
    focusOnIdle={{ min: 10, max: 50 }}
    onMountAutoFocus={(details) => details.cancel()}
    onUnmountAutoFocus={(details) => details.cancel()}
  />
}
;<Anchor href="/guide" download="guide.txt" />
;<Anchor href="/guide" hrefLang="en" referrerPolicy="origin" download type="text/plain" />
;<Tabs.Frame />
;<Slot onPress={() => {}} accessibilityLabel="Add" style={{ opacity: 0.5 }}>
  <button type="button" />
</Slot>
;<Image style={{ tintColor: 'red', resizeMode: 'cover', overlayColor: 'black' }} />
;<Menu.ItemImage source={{ uri: 'file:///icon.png' }} ios={{ lazy: true }} />
;<Menu.RadioItem value="x" hidden>
  Choice
</Menu.RadioItem>
;<Input onCopy={() => {}} onPaste={() => {}} onCut={() => {}} />
;<Input inlist="" />
;<TextArea inlist="" />
;<Image inlist="" />
function readTextArea(host: HTMLTextAreaElement & { files?: never }) {
  return host.value
}
;<TextArea cols={20} onChange={(event) => readTextArea(event.currentTarget)} />
;<StyledTextArea
  size="sm"
  wrap="soft"
  onChange={(event) => readTextArea(event.currentTarget)}
/>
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
type Reject<T extends false> = T
type Includes<T, K extends PropertyKey> = K extends keyof T ? true : false

type DialogPolicy = 'trapFocus' | 'disableOutsidePointerEvents' | 'branches'

export type InvalidPublicBindings = [
  Reject<Includes<ComponentProps<typeof StyledSelect.Viewport>, 'size'>>,
  Reject<
    Includes<
      ComponentProps<typeof StyledSelect.Content>,
      'enabled' | 'trapped' | 'onMountAutoFocus' | 'onUnmountAutoFocus'
    >
  >,
  Reject<Includes<ComponentProps<typeof Dialog.Content>, DialogPolicy>>,
  Reject<Includes<ComponentProps<typeof StyledDialog.Content>, DialogPolicy>>,
  Reject<Includes<ComponentProps<typeof AlertDialog.Content>, DialogPolicy>>,
  Reject<Includes<ComponentProps<typeof Popover.Content>, 'branches'>>,
  Reject<Includes<ComponentProps<typeof StyledPopover.Content>, 'branches'>>,
  Reject<number extends ComponentProps<typeof View>['download'] ? true : false>,
  Reject<boolean extends ComponentProps<typeof View>['rel'] ? true : false>,
  Reject<boolean extends ComponentProps<typeof Input>['inlist'] ? true : false>,
  Reject<boolean extends ComponentProps<typeof TextArea>['inlist'] ? true : false>,
  Reject<boolean extends ComponentProps<typeof Image>['inlist'] ? true : false>,
  Reject<
    string extends ComponentProps<typeof Dismissable>['onPointerDownCapture']
      ? true
      : false
  >,
  Reject<
    string extends ComponentProps<typeof Dialog.Content>['onFocusCapture'] ? true : false
  >,
  Reject<
    string extends ComponentProps<typeof Popover.Content>['onBlurCapture'] ? true : false
  >,
  Reject<number extends ComponentProps<typeof Anchor>['download'] ? true : false>,
  Reject<typeof wrongHost extends ComponentProps<typeof Surface>['ref'] ? true : false>,
  Reject<Includes<ComponentProps<typeof Dialog>, 'ref'>>,
  Reject<Includes<ComponentProps<typeof AlertDialog>, 'modal' | 'ref'>>,
  Reject<Includes<ComponentProps<typeof StyledDialog>, 'ref'>>,
  Reject<Includes<ComponentProps<typeof Tooltip>, 'ref'>>,
  Reject<{} extends ComponentProps<typeof ThestralUIProvider> ? true : false>,
  Reject<Includes<ComponentProps<typeof Sheet>, 'handleDisableScroll'>>,
  Reject<Includes<ComponentProps<typeof Popover.Content>, 'freezeContentsWhenHidden'>>,
]

export function useControlBindings() {
  focusFocusable('search', true)
  useFocusable({ props: {}, ref: () => {} })
  const buttonRef = createRef<HTMLButtonElement>()
  const { switchRef } = useSwitch({}, [false, () => {}], buttonRef)
  return <button type="button" ref={switchRef} />
}

const tokens = createTokens({
  size: { sm: '2rem', md: 16 },
  space: { 1: '10%' },
  custom: { x: 1, y: 'y', hairline: px(2) },
})
export const relative: string = tokens.size.sm.val
export const absolute: number = tokens.size.md.val
export const gap: string = tokens.space['1'].val
export const custom: number = tokens.custom.x.val
export const hairline: number = tokens.custom.hairline.val

const artwork = createTokens({ artwork: { thumbnail: 57 } } as const)
export const thumbnail: 57 = artwork.artwork.thumbnail.val

type PopupProps = ComponentProps<typeof import('@thestralui/popper').PopperProvider>
type SelectionProps = ComponentProps<typeof import('@thestralui/select').SelectProvider>
type PresenceProps = ComponentProps<
  typeof import('@thestralui/animate-presence').PresenceChild
>
type LogoProps = ComponentProps<typeof import('@thestralui/logo').ThestralUILogo>
type RuntimeProps = ComponentProps<
  typeof import('@thestralui/web/internal-runtime').ThestralUIProvider
>

// Check the installed skin entry as well as the behavior package. An inaccessible
// deep import in a generated declaration can erase both indexed access types.
type ToggleItem = ComponentProps<typeof import('thestralui/toggle-group').ToggleGroupItem>

export type InvalidForwardedProps = [
  Reject<
    number extends ComponentProps<typeof StyledDialog.FocusScope>['loop'] ? true : false
  >,
  Reject<
    string extends ComponentProps<typeof StyledPopover.FocusScope>['trapped']
      ? true
      : false
  >,
  Reject<
    string extends ComponentProps<typeof StyledSelect.FocusScope>['enabled']
      ? true
      : false
  >,
  Reject<Includes<ComponentProps<typeof StyledDialog.FocusScope>, 'asChild'>>,
  Reject<typeof wrongHost extends LogoProps['ref'] ? true : false>,
  Reject<typeof wrongHost extends PopupProps['arrowRef'] ? true : false>,
  Reject<string extends PopupProps['context'] ? true : false>,
  Reject<number extends SelectionProps['value'] ? true : false>,
  Reject<string extends PresenceProps['custom'] ? true : false>,
  Reject<{} extends RuntimeProps ? true : false>,
  Reject<number extends ToggleItem['activeStyle'] ? true : false>,
  Reject<boolean extends ToggleItem['activeTheme'] ? true : false>,
]

export const arrowHost: PopupProps['arrowRef'] = host
export const logoHost: LogoProps['ref'] = host
export const single: SelectionProps['value'] = 'a'
export const multiple: SelectionProps['value'] = ['a', 'b']
export const exitProps: PresenceProps['custom'] = { direction: 1 }
export const activeTheme: ToggleItem['activeTheme'] = 'brand'
