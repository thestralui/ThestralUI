import { htmlTemplates } from '../../../styling/html/htmlHosts'
import { mergeRenderElementProps } from '../../../styling/mergeRenderElementProps'
const HostSpan = htmlTemplates.span.type

import { containsLinkSelection } from '../../../runtime/ports/navigation-focus'
import { webNavigation as web } from '../../../styling/ports/web-navigation'
export {
  I18nManager,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from '../../../styling/ports/web-navigation'
import {
  cloneElement,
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

import { wideNavigationWidth } from './navigation-layout'

type Primitives = typeof web
type HoldEvent = Parameters<
  NonNullable<ComponentProps<Primitives['Pressable']>['onLongPress']>
>[0]
export function useVoiceOver() {
  return false
}

export function PortraitImage({
  uri,
  onError,
}: {
  uri: string
  onError: () => void
}): ReactElement {
  return createElement(htmlTemplates.img.type, {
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
export const hideSearchKeyboard:
  | ((row: ComponentRef<Primitives['View']>, restoring?: boolean) => boolean)
  | undefined = undefined
type LinkProps = ComponentPropsWithoutRef<Primitives['Pressable']> & {
  href?: string
  render?: ReactElement
}

function RouterLink({
  linkElement,
  ...props
}: ComponentProps<'a'> & { linkElement: ReactElement<ComponentProps<'a'>> }) {
  return cloneElement(
    linkElement,
    mergeRenderElementProps(linkElement.props, props, props.children)
  )
}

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
  if (props.render) {
    const { render, ...rest } = props
    const host = { linkHost: { component: RouterLink, element: render } }
    return <web.Pressable {...rest} {...host} ref={ref} />
  }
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
    onClickCapture(event: MouseEvent<React.ComponentRef<'span'>>) {
      if (!heldMouseLink.current) return
      heldMouseLink.current = false
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.detail === 0 ||
        containsLinkSelection(event.currentTarget)
      )
        return
      event.stopPropagation()
      onPress?.(event)
    },
  }
  return (
    <HostSpan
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
    </HostSpan>
  )
})
type TextProps = ComponentProps<typeof web.Text>
const headingDirection = { direction: 'inherit' } as const

function Heading(props: TextProps) {
  const { width } = web.useWindowDimensions()
  if (width < wideNavigationWidth) return createElement(web.Text, props)
  // A place name keeps its own reading order while its heading aligns with the pane.
  return createElement(
    web.Text,
    { ...props, style: [headingDirection, props.style] },
    createElement(htmlTemplates.bdi.type, undefined, props.children)
  )
}

export function Text(props: TextProps): ReactElement {
  return createElement(props.accessibilityRole === 'header' ? Heading : web.Text, props)
}
export function enterKeyType() {
  return 'enter' as const
}
