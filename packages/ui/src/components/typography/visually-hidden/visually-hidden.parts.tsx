'use client'

import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ReactNode,
  type FocusEvent,
} from 'react'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import {
  type TamaDefer,
  type ThestralUIComponent,
  type ThestralUITextElement,
  type TextNonStyleProps,
  type TextStylePropsBase,
} from '../../../styling/types/types'
import { Text } from '../../../styling/Text'
import { View } from '../../../styling/View'
import { styled } from '../../../styling/styled'

const hiddenBox = { side: 1 } as const

// Standard "sr-only" visually-hidden style block:
// - position: absolute + 1x1 clipped box so it consumes no layout
// - overflow: hidden + clip so the content isn't painted
// - margin: -1 + border: 0 to neutralize the 1x1 box visually
// - whiteSpace: nowrap so wrapped text doesn't fight the 1x1 width
//
// We intentionally do NOT use display: none, visibility: hidden, or opacity: 0,
// because each of those also hides the content from assistive tech on web.
const VisuallyHiddenFrame = styled(Text, {
  displayName: 'VisuallyHidden',

  position: 'absolute',
  width: hiddenBox.side,
  height: hiddenBox.side,
  margin: -hiddenBox.side,
  padding: 0,
  borderWidth: 0,
  zIndex: -10000,
  overflow: 'hidden',
  pointerEvents: 'none',

  ...(isWeb && {
    // sr-only style block; clipPath is the modern replacement for clip
    // and is what tailwind's sr-only uses.
    clip: 'rect(0, 0, 0, 0)' as any,
    clipPath: 'inset(50%)' as any,
    whiteSpace: 'nowrap' as any,
    wordWrap: 'normal' as any,
  }),

  variants: {
    preserveDimensions: {
      false: {
        position: 'absolute',
        width: hiddenBox.side,
        height: hiddenBox.side,
        margin: -hiddenBox.side,
      },
      true: {
        margin: 0,
        position: 'relative',
        width: 'auto',
        height: 'auto',
        ...(isWeb && {
          whiteSpace: 'pre-wrap' as const,
          wordWrap: 'break-word' as const,
        }),
        ...(!isWeb && { color: 'transparent' }),
        // Android draws an explicitly colored span over its parent's ink.
        // Filter the painted paragraph while keeping the accessible host opaque.
        ...(isAndroid && { filter: 'opacity(0)' }),
      },
    },

    // Escape hatch to fully reveal the element (the old "not-sr-only").
    visible: {
      true: {
        position: 'relative',
        width: 'auto',
        height: 'auto',
        margin: 0,
        padding: 0,
        zIndex: 1,
        overflow: 'visible',
        opacity: 1,
        ...(!isWeb && { color: 'color' }),
        ...(isAndroid && { filter: 'none' }),
        pointerEvents: 'auto',
        ...(isWeb && {
          clip: 'auto' as any,
          clipPath: 'none' as any,
          whiteSpace: 'normal' as any,
          wordWrap: 'break-word' as const,
        }),
      },
    },
  } as const,
})

// Native nested Text contributes an attributed run inside the accessible
// paragraph. Hide its ink and shadow without zeroing the paragraph's alpha,
// which would also remove the focus target from the accessibility tree.
const HiddenRun = styled(Text, {
  opacity: 0,
  textShadowColor: 'transparent',
  textShadowRadius: 0,
  variants: {
    visible: { true: { opacity: 1 } },
  },
})

export const VisuallyHidden: ThestralUIComponent<
  TamaDefer,
  ThestralUITextElement,
  TextNonStyleProps,
  TextStylePropsBase,
  {
    visible?: boolean | undefined
    preserveDimensions?: boolean | undefined
  }
> = createStyledHOC(VisuallyHiddenFrame, function VisuallyHidden(props, forwardedRef) {
  const { visible, ...rest } = props as any
  // asChild omits a styled component's defaults. Rendering the supplied
  // element instead keeps the hiding rules and merges the same host props.
  if (rest.asChild && isValidElement<{ children?: ReactNode }>(rest.children)) {
    rest.render = rest.children
    rest.children = rest.children.props.children
    delete rest.asChild
  }

  const [focused, setFocused] = useState(false)
  if (isWeb) {
    const { onFocus, onBlur } = rest
    rest.onFocus = (event: FocusEvent) => {
      setFocused(true)
      onFocus?.(event)
    }
    rest.onBlur = (event: FocusEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      onBlur?.(event)
    }
  }
  // When `visible` is true the user opted out of hiding entirely — pass through.
  if (visible === true || focused) {
    return <VisuallyHiddenFrame ref={forwardedRef} {...rest} visible />
  }

  if (!isWeb && !rest.render) {
    const targets = Children.toArray(rest.children)
    if (
      targets.length > 1 &&
      targets.every(
        (child) =>
          isValidElement<Record<string, unknown>>(child) &&
          (child.props.accessible ||
            child.props.accessibilityLabel ||
            child.props['aria-label'] ||
            child.props.role)
      )
    ) {
      // A native Text combines its descendant runs into one accessible label.
      // A grouping View lets individually named children own separate stops.
      rest.render = <View />
      rest.accessible = false
      // The grouping View cannot hide ink by inheriting a transparent text
      // color. Mask each paragraph's runs without hiding its accessible host.
      rest.children = targets.map((child) =>
        isThestralUIElement(child) && child.type.staticConfig.isText
          ? cloneElement(
              child,
              undefined,
              <HiddenRun visible={visible}>{child.props.children}</HiddenRun>
            )
          : child
      )
    }
  }

  // Android text managers map accessible to keyboard focusability. Keep
  // passive annotations available separately to TalkBack, without creating
  // an invisible stop for external keyboards or grouping named children.
  const passive =
    isAndroid && !rest.onPress && !rest.onLongPress && rest.accessible !== false
  const a11yProps = isWeb
    ? ({ 'aria-hidden': false } as any)
    : ({
        accessible: !passive,
        ...(isAndroid && { importantForAccessibility: 'yes' as const }),
        ...(passive && { screenReaderFocusable: true }),
      } as any)

  if (!isWeb && !rest.preserveDimensions) {
    rest.minWidth = 0
    rest.minHeight = 0
    rest.backgroundColor = 'transparent'
    rest.borderWidth = 0
    rest.color = 'transparent'
  }
  if (isAndroid) rest.focusable = false
  if (
    !isWeb &&
    (!rest.render ||
      (isThestralUIElement(rest.render) && rest.render.type.staticConfig.isText))
  ) {
    rest.children = <HiddenRun visible={visible}>{rest.children}</HiddenRun>
  }
  return (
    <VisuallyHiddenFrame ref={forwardedRef} {...a11yProps} {...rest} visible={visible} />
  )
}) as any
