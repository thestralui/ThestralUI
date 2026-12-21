import { navigation as web } from '@thestralui/react-native-web-lite/navigation'
import {
  createElement,
  forwardRef,
  useRef,
  type ComponentProps,
  type ComponentPropsWithoutRef,
  type ComponentRef,
  type MouseEvent,
  type ForwardRefExoticComponent,
  type RefAttributes,
  type ReactElement,
} from 'react'

import { wideNavigationWidth } from './navigationLayout'

type Primitives = typeof web
type HoldEvent = Parameters<
  NonNullable<ComponentProps<Primitives['Pressable']>['onLongPress']>
>[0]
export function useVoiceOver() {
  return false
}

export function PortraitImage({ uri, onError }: { uri: string; onError: () => void }) {
  return createElement('img', {
    src: uri,
    alt: '',
    'aria-hidden': true,
    draggable: false,
    width: 32,
    height: 32,
    onError,
    style: {
      display: 'block',
      objectFit: 'cover',
      width: 32,
      height: 32,
      pointerEvents: 'none',
    },
  })
}
export const I18nManager: Primitives['I18nManager'] = web.I18nManager
export const Platform: Primitives['Platform'] = web.Platform
export const focusSelectedTab = undefined
export const hideSearchKeyboard:
  | ((row: ComponentRef<Primitives['View']>, restoring?: boolean) => boolean)
  | undefined = undefined
type LinkProps = ComponentPropsWithoutRef<Primitives['Pressable']> & { href?: string }

type LinkComponent = ForwardRefExoticComponent<
  LinkProps & RefAttributes<ComponentRef<Primitives['Pressable']>>
>
export const Pressable: LinkComponent = forwardRef<
  ComponentRef<Primitives['Pressable']>,
  LinkProps
>(function NavigationPressable(props, ref) {
  const heldMouseLink = useRef(false)
  const primaryMouse = useRef(false)
  const { onLongPress, onPressIn, onPress } = props
  if (!props.href || !onLongPress) return <web.Pressable {...props} ref={ref} />

  // The tab navigator supplies a long-press emitter even for links with no listener.
  // A primary mouse release still activates the link unless the gesture was consumed.
  const events = {
    onPressIn(event: HoldEvent) {
      heldMouseLink.current = false
      onPressIn?.(event)
    },
    onLongPress(event: HoldEvent) {
      onLongPress(event)
      heldMouseLink.current = primaryMouse.current && !event.isDefaultPrevented()
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!heldMouseLink.current) return
      heldMouseLink.current = false
      const selection = event.currentTarget.ownerDocument.getSelection()
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.detail === 0 ||
        (selection &&
          !selection.isCollapsed &&
          event.currentTarget.contains(selection.anchorNode))
      )
        return
      event.stopPropagation()
      onPress?.(event)
    },
  }
  return (
    <span
      style={{ display: 'contents' }}
      onPointerDownCapture={(event) => {
        primaryMouse.current = event.pointerType === 'mouse' && event.button === 0
        heldMouseLink.current = false
      }}
      onPointerCancel={() => {
        heldMouseLink.current = false
      }}
    >
      <web.Pressable
        {...props}
        onClickCapture={events.onClickCapture}
        onLongPress={events.onLongPress}
        onPressIn={events.onPressIn}
        ref={ref}
      />
    </span>
  )
})
export const ScrollView: Primitives['ScrollView'] = web.ScrollView
export const StyleSheet: Primitives['StyleSheet'] = web.StyleSheet
type TextProps = ComponentProps<typeof web.Text>
const headingDirection = { direction: 'inherit' } as const

function Heading(props: TextProps) {
  const { width } = web.useWindowDimensions()
  if (width < wideNavigationWidth) return createElement(web.Text, props)
  // A place name keeps its own reading order while its heading aligns with the pane.
  return createElement(
    web.Text,
    { ...props, style: [headingDirection, props.style] },
    createElement('bdi', undefined, props.children)
  )
}

export function Text(props: TextProps): ReactElement {
  return createElement(props.accessibilityRole === 'header' ? Heading : web.Text, props)
}
export function enterKeyType() {
  return 'enter' as const
}
export const TextInput: Primitives['TextInput'] = web.TextInput
export const View: Primitives['View'] = web.View
export const useWindowDimensions: Primitives['useWindowDimensions'] =
  web.useWindowDimensions
