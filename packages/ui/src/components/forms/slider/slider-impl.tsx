import { createRefComponent } from '../../../runtime/refs/compose-refs'
/* -------------------------------------------------------------------------------------------------
 * SliderImpl
 * -----------------------------------------------------------------------------------------------*/

import { isWeb as runtimeIsWeb } from '../../../runtime/environment'
import type {
  ThestralUIElement,
  WithDeclaredVariants,
} from '../../../styling/types/types'
import { styled } from '../../../styling/styled'
import { YStack } from '../../layout/stack'
import * as React from 'react'

import {
  ARROW_KEYS,
  PAGE_KEYS,
  sliderTouchAction,
  useSliderContext,
} from './slider.constants'
import { SliderResponder } from './slider-responder'
import type { ScopedProps, SliderImplProps } from './slider.types'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

// Unstyled track container: positioning only. Track thickness lives in the
// thestralui skin (slider.skin.tsx).
const SliderFrameBase = styled(YStack, {
  position: 'relative',
  justifyContent: 'center',
  alignItems: 'center',

  variants: {
    orientation: {
      horizontal: {},
      vertical: {},
    },
  } as const,
})

export const SliderFrame: WithDeclaredVariants<typeof SliderFrameBase, 'orientation'> =
  SliderFrameBase

export const SliderImpl = createRefComponent<ThestralUIElement, SliderImplProps>(
  (props: ScopedProps<SliderImplProps>, forwardedRef) => {
    const {
      __scopeSlider,
      onSlideStart,
      onSlideMove,
      onSlideEnd,
      onHomeKeyDown,
      onEndKeyDown,
      onStepKeyDown,
      children,
      ...sliderProps
    } = props
    const context = useSliderContext(__scopeSlider)
    const { onResponderGrant, onResponderMove, onResponderRelease } = props

    const handleResponderGrant = React.useCallback(
      (event: any) => {
        onResponderGrant?.(event)
        // Both Fabric and DOM events may target a mark inside a thumb.
        // Find the registered host before choosing a drag or a track jump.
        let target = event.target
        let thumbIndex = context.thumbs.get(target)
        while (thumbIndex === undefined && target && target !== event.currentTarget) {
          target = target.parentNode
          thumbIndex = context.thumbs.get(target)
        }
        const isStartingOnThumb = thumbIndex !== undefined

        // Prevent browser focus behaviour because we focus a thumb manually when values change.
        // Touch devices have a delay before focusing so won't focus if touch immediately moves
        // away from target (sliding). We want thumb to focus regardless.
        // An iframe thumb belongs to a different window's React.ComponentRef<'span'> class.
        if (isWeb && isStartingOnThumb && typeof target.focus === 'function')
          target.focus()

        // Thumbs won't receive focus events on native, so we have to manually
        // set the value index to change when sliding starts on a thumb.
        if (!isWeb && thumbIndex !== undefined) {
          context.valueIndexToChangeRef.current = thumbIndex
        }

        onSlideStart(event, isStartingOnThumb ? 'thumb' : 'track')
      },
      [context, onSlideStart, onResponderGrant]
    )

    const handleResponderMove = React.useCallback(
      (event: any) => {
        onResponderMove?.(event)
        event.stopPropagation()
        onSlideMove(event)
      },
      [onSlideMove, onResponderMove]
    )

    const handleResponderRelease = React.useCallback(
      (event: any) => {
        onResponderRelease?.(event)
        onSlideEnd(event)
      },
      [onSlideEnd, onResponderRelease]
    )

    // Slot the authored frame itself. The responder only owns its contents.
    const rail =
      sliderProps.asChild &&
      React.isValidElement<{ children?: React.ReactNode }>(children)
        ? children
        : undefined
    const responder = (
      <SliderResponder
        disabled={context.disabled}
        isLocked={() =>
          !!context.lockedThumbs?.size &&
          context.lockedThumbs.size === context.values.length
        }
        onResponderGrant={handleResponderGrant}
        onResponderMove={handleResponderMove}
        onResponderRelease={handleResponderRelease}
      >
        {rail ? rail.props.children : children}
      </SliderResponder>
    )
    return (
      <SliderFrame
        ref={forwardedRef as any}
        {...(isWeb &&
          !context.disabled && {
            // Reserve only the drag axis. The browser owns page panning and zoom.
            touchAction: sliderTouchAction(context.orientation),
          })}
        {...sliderProps}
        data-orientation={sliderProps.orientation}
        {...(isWeb && {
          onKeyDown: (event) => {
            sliderProps.onKeyDown?.(event)
            if (event.defaultPrevented) return
            if (event.key === 'Home') {
              onHomeKeyDown(event)
              // Prevent scrolling to page start
              event.preventDefault()
            } else if (event.key === 'End') {
              onEndKeyDown(event)
              // Prevent scrolling to page end
              event.preventDefault()
            } else if (PAGE_KEYS.concat(ARROW_KEYS).includes(event.key)) {
              onStepKeyDown(event)
              // Prevent scrolling for directional key presses
              event.preventDefault()
            }
          },
        })}
      >
        {rail ? React.cloneElement(rail, undefined, responder) : responder}
      </SliderFrame>
    )
  }
)
