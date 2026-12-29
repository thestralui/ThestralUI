'use client'

import { compactTarget } from '../../../../../core/src/geometry/compact-target'
import { nativeControlTarget } from '../../native-control-target'
import {
  createSwitch,
  SwitchFrame as SwitchBehaviorFrame,
  SwitchThumbFrame as SwitchBehaviorThumbFrame,
} from './index'
import { type ComponentSize, type GetProps } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { resolveSizing } from '../../../styling/resolveSizing'
import { styled } from '../../../styling/styled'

export type SwitchSize = ComponentSize | boolean

const switchMetrics = {
  thumbInset: 2,
  aspect: 1.9,
  pill: 1000,
  thumbElevation: '0 1px 2px rgba(0,0,0,0.18)',
} as const

// the track is the ladder's square stretched into a pill (1.9 wide), so a
// switch and a checkbox at the same size read as the same weight
const getSwitchTrackSize = styled.dynamic<SwitchSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  const target = isWeb && compactTarget(sizing.square)
  return {
    width: Math.round(sizing.square * switchMetrics.aspect),
    height: sizing.square,
    minHeight:
      process.env.THESTRALUI_TARGET === 'web' && sizing.square < 24
        ? `${sizing.square}px touchable:24px`
        : sizing.square,
    // Reserve the full gap below the track so sibling margins cannot collapse.
    ...(target && { marginBottom: target.blockSpace, top: target.blockInset }),
  }
})

// the thumb insets by the track's 2px padding on every side
const getSwitchThumbSize = styled.dynamic<SwitchSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  const side = sizing.square - switchMetrics.thumbInset * 2
  return {
    width: side,
    height: side,
  }
})

export const SwitchFrame = styled(SwitchBehaviorFrame, {
  displayName: 'Switch',
  borderRadius: switchMetrics.pill,
  padding: switchMetrics.thumbInset,
  // Selection inverts the theme. Keep the mauve ring on the page
  // side of the border so the two strokes remain distinct.
  outlineColor: isWeb
    ? 'focus-visible:color-mix(in srgb, outline-color 49%, border-color-disabled) dark:focus-visible:outline-color disabled:border-color-disabled'
    : 'focus-visible:outline-color disabled:border-color-disabled',
  ...(isWeb && { outlineOffset: 'focus-visible:1px' }),
  outlineStyle: 'focus-visible:solid',
  outlineWidth: 'focus-visible:2px',
  variants: {
    size: getSwitchTrackSize,

    // The off track must contrast with both the page and the white thumb.
    // On switches to the brand theme and its matching foreground.
    active: {
      true: { backgroundColor: 'background disabled:background/45' },
      false: {
        backgroundColor: isWeb
          ? 'border-color dark:color-4 dark:hover:color-5 disabled:color-4/45 dark:disabled:color-4/45'
          : 'color-4 hover:color-5 disabled:color-4/45',
      },
    },

    disabled: {
      true: { cursor: 'not-allowed', borderColor: 'border-color-disabled' },
    },
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

export const SwitchThumbFrame = styled(SwitchBehaviorThumbFrame, {
  displayName: 'SwitchThumb',
  opacity: 'disabled:0.45',
  borderRadius: switchMetrics.pill,
  boxShadow: switchMetrics.thumbElevation,
  variants: {
    size: getSwitchThumbSize,

    // the knob stays the light one against the trough in both schemes, and
    // becomes the brand foreground once the track flips to the brand fill.
    active: {
      true: { backgroundColor: 'color' },
      false: { backgroundColor: 'white' },
    },
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

const SwitchControlFrame = nativeControlTarget.host
  ? createStyledHOC(SwitchFrame, (props, ref) => (
      <SwitchFrame
        {...props}
        {...(props.render === 'button' && !props.asChild && nativeControlTarget.host)}
        ref={ref}
      />
    ))
  : SwitchFrame

export const Switch = createSwitch({
  Frame: SwitchControlFrame,
  Thumb: SwitchThumbFrame,
  activeTheme: 'brand',
})

export const SwitchThumb = Switch.Thumb

export type SwitchProps = GetProps<typeof Switch>
