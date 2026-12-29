'use client'

// Styled Slider = the unstyled @thestralui/ui Slider behavior + the default v2-look
// skin (track color, fill color, thumb border/background) and the size table.
// The behavior frames keep fill/clip/positioning and the thumb math. Single skin
// definition; the shadcn registry item is generated from this file.
import { nativeControlTarget } from '../../native-control-target'
import {
  type ComponentSize,
  type WithDeclaredVariants,
  type ThestralUIElement,
} from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { createStyledContext } from '../../../styling/createStyledContext'
import { isWeb } from '../../../runtime/environment'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { Slider as UiSlider } from './index'
import type * as React from 'react'

export type SliderSize = ComponentSize | boolean

// the track is composed below the root, so it never sees the root's orientation
// prop: the root republishes size + orientation here for the track resolver
const SliderSizeContext = createStyledContext<{
  size?: SliderSize
  orientation?: 'horizontal' | 'vertical'
}>({ size: 'md', orientation: 'horizontal' })

const resolveSliderSize = (size: unknown): keyof typeof sliderThumbSize =>
  typeof size === 'string' && size in sliderThumbSize
    ? (size as keyof typeof sliderThumbSize)
    : 'md'

// the thumb is a line-height tall circle
function thumbBox(side: number) {
  const minimum =
    process.env.THESTRALUI_TARGET === 'web' && side < 24
      ? (`${side}px touchable:24px` as const)
      : side
  return { width: side, height: side, minWidth: minimum, minHeight: minimum }
}

const sliderThumbSize = {
  xs: thumbBox(16),
  sm: thumbBox(20),
  md: thumbBox(20),
  lg: thumbBox(24),
  xl: thumbBox(28),
} as const

// An unsized track and its fill both keep rounded ends.
const railMetrics = { pill: 100_000 } as const

// the track is a thin bar: the control height over six, rounded
const sliderTrackSize = {
  xs: 4,
  sm: 5,
  md: 6,
  lg: 7,
  xl: 8,
} as const

export const SliderTrackFrame = styled(UiSlider.Track, {
  displayName: 'SliderTrack',
  context: SliderSizeContext,
  // The rail must contrast with both the surface and the filled range.
  backgroundColor: isWeb ? 'border-color' : 'background-press',
  borderRadius: railMetrics.pill,
}).resolve((props) => {
  const size = props.size as SliderSize | undefined
  if (size == null || size === false) return
  const thickness = sliderTrackSize[resolveSliderSize(size)]
  return {
    [props.orientation === 'vertical' ? 'width' : 'height']: thickness,
    borderRadius: thickness,
  }
})

export const SliderTrack = SliderTrackFrame

export const SliderActiveFrame = styled(UiSlider.TrackActive, {
  displayName: 'SliderTrackActive',
  backgroundColor: 'color',
  borderRadius: railMetrics.pill,
})

export const SliderActive = SliderActiveFrame

const ThumbControl = nativeControlTarget.host
  ? createStyledHOC(UiSlider.Thumb, (props, ref) => (
      <UiSlider.Thumb
        {...(!props.asChild && nativeControlTarget.host)}
        {...props}
        ref={ref}
      />
    ))
  : UiSlider.Thumb

const SliderThumbFrameBase = styled(ThumbControl, {
  displayName: 'SliderThumb',
  context: SliderSizeContext,
  borderWidth: 2,
  borderColor: isWeb
    ? 'border-color hover:placeholder-color/83 dark:hover:placeholder-color/55 press:color/64 dark:press:placeholder-color/83 disabled:border-color-disabled dark:disabled:border-color-disabled'
    : 'border-color hover:border-color-hover press:border-color-press disabled:border-color-disabled',
  backgroundColor:
    'background hover:background-hover press:background-press disabled:background/45',
  outlineStyle: 'focus-visible:solid',
  outlineWidth: 'focus-visible:2px',
  // During a drag the inset ring touches both the surface and the pressed
  // fill. Compensate for the web press fade without changing the fill.
  outlineColor: isWeb
    ? 'focus-visible:outline-color light:focus-visible:hover:color-mix(in srgb, outline-color 82%, placeholder-color) light:focus-visible:press:color-mix(in srgb, placeholder-color 86%, color) disabled:border-color-disabled'
    : 'focus-visible:outline-color disabled:border-color-disabled',
  variants: {
    size: {
      ...sliderThumbSize,
      true: sliderThumbSize.md,
    },
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

export const SliderThumbFrame: WithDeclaredVariants<
  typeof SliderThumbFrameBase,
  'orientation'
> = SliderThumbFrameBase
export const SliderThumb = SliderThumbFrame

// see Dialog.tsx: withStaticProperties assigns in place, so composing onto UiSlider
// would rewrite @thestralui/ui's own Slider.Track/.TrackActive/.Thumb for every consumer
// of the unstyled package.
const SliderRoot = createRefComponent<
  ThestralUIElement,
  React.ComponentProps<typeof UiSlider>
>(function Slider(props, ref) {
  const size = resolveSliderSize(props.size)
  const crossSize = Math.max(24, sliderThumbSize[size].width)
  return (
    <SliderSizeContext.Provider
      size={size}
      orientation={props.orientation ?? 'horizontal'}
    >
      <UiSlider
        {...(nativeControlTarget.minimumFrame ??
          (props.orientation === 'vertical'
            ? { minWidth: crossSize }
            : { minHeight: crossSize }))}
        {...props}
        // A native control with no explicit size keeps its platform geometry.
        size={
          !isWeb && shouldRenderNativePlatform(props.native)
            ? props.size
            : sliderThumbSize[size].width
        }
        ref={ref}
      />
    </SliderSizeContext.Provider>
  )
})

export const Slider = withStaticProperties(SliderRoot, {
  Track: SliderTrack,
  TrackActive: SliderActive,
  Thumb: SliderThumb,
})
