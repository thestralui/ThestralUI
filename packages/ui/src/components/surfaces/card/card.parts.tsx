import { YStack } from '../../layout/stack'
import type { GetProps } from '../../../styling/types/types'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { type NativeValue } from '@thestralui/core/controls/platform'
import {
  shouldRenderNativePlatform,
  guardDrawnControl,
} from '../../../runtime/ports/control-mode'
import { SystemCard } from '../../../styling/systemComponents'

// Match the offset, blur and strength of the native grouped card.
const cardElevation = { raised: '0 2px 6px rgba(0,0,0,0.18)' } as const

// The base frame provides layout and explicitly selected surfaces. The skin
// supplies the default background, radius and section padding.
const DrawnCard = styled(YStack, {
  displayName: 'Card',
  position: 'relative',
  variants: {
    variant: {
      filled: { backgroundColor: 'background' },
      elevated: {
        backgroundColor: 'background',
        boxShadow: cardElevation.raised,
      },
      outlined: {
        backgroundColor: 'background',
        borderWidth: 1,
        borderColor: 'border-color',
      },
    },
  } as const,
})

type CardOptions = {
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  variant?: 'filled' | 'elevated' | 'outlined'
}

const NativeCardFrame = createStyledHOC(
  DrawnCard,
  function Card(options: CardOptions, ref) {
    const { native, variant, ...props }: CardOptions & GetProps<typeof DrawnCard> =
      options
    const platform = shouldRenderNativePlatform(native)
    if (platform === 'ios' && !guardDrawnControl('Card', 'UIKit has no card control.'))
      return null
    if (platform === 'android' || platform === 'ios') {
      if (!props.asChild && !props.render) {
        const { children, ...frame } = props
        return (
          <YStack {...frame} asChild ref={ref}>
            <SystemCard variant={variant ?? 'filled'}>{children}</SystemCard>
          </YStack>
        )
      }
      if (process.env.NODE_ENV !== 'production')
        console.warn(
          '[ThestralUI] Card native cannot replace a custom render target or asChild. Using the drawn card.'
        )
    }
    const layers: unknown[] = [props.style]
    const style = Object.assign({}, ...layers.flat(Infinity))
    const radius = props.borderRadius ?? style.borderRadius
    const square =
      radius === 0 ||
      (style.borderTopLeftRadius === 0 &&
        style.borderTopRightRadius === 0 &&
        style.borderBottomLeftRadius === 0 &&
        style.borderBottomRightRadius === 0)
    // Clip painted sections to rounded corners. A square container must
    // leave room for its children's platform shadows and touch targets.
    return (
      <DrawnCard
        overflow={square ? 'visible' : 'hidden'}
        {...props}
        variant={variant}
        ref={ref}
      />
    )
  }
)

// A styled HOC receives web interaction handlers from the skin, making the
// card itself a keyboard target ahead of its buttons. Keep the plain web frame
// and consume the platform option without forwarding it to the DOM.
export const CardFrame = (
  isWeb
    ? styled(
        DrawnCard,
        {
          displayName: 'Card',
          // Keep the header and footer above the background inside this card.
          isolation: 'isolate',
          variants: { native: {} },
        },
        { neverFlatten: 'native' }
      )
    : NativeCardFrame
) as typeof NativeCardFrame

export const CardHeader = styled(YStack, {
  displayName: 'CardHeader',
  zIndex: 10,
  backgroundColor: 'transparent',
  marginBottom: 'auto',
})

export const CardFooter = styled(CardHeader, {
  displayName: 'CardFooter',
  flexWrap: 'wrap',
  wordBreak: 'web:break-word',
  zIndex: 5,
  flexDirection: 'row',
  marginTop: 'auto',
  marginBottom: 0,
}).resolve((_, { largeText }) => (largeText ? { flexDirection: 'column' } : undefined))

export const CardBackground = styled(YStack, {
  displayName: 'CardBackground',
  zIndex: -1,
  position: 'absolute',
  inset: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
  'aria-hidden': true,
  ...(isWeb
    ? { inert: true }
    : {
        accessible: false,
        focusable: false,
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants' as const,
      }),
  padding: 0,
})

export type CardHeaderProps = GetProps<typeof CardHeader>
export type CardFooterProps = GetProps<typeof CardFooter>
export type CardProps = GetProps<typeof CardFrame>

export const Card = withStaticProperties(CardFrame, {
  Header: CardHeader,
  Footer: CardFooter,
  Background: CardBackground,
})
