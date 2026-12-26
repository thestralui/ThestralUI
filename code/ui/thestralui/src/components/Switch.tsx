'use client'

import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import {
  createSwitch,
  SwitchFrame as SwitchBehaviorFrame,
  SwitchThumbFrame as SwitchBehaviorThumbFrame,
} from '@thestralui/switch'
import {
  type ComponentSize,
  createStyledHOC,
  type GetProps,
  isWeb,
  resolveSizing,
  styled,
} from '@thestralui/core'

export type SwitchSize = ComponentSize | boolean

const THUMB_INSET = 2

// the track is the ladder's square stretched into a pill (1.9 wide), so a
// switch and a checkbox at the same size read as the same weight
const getSwitchTrackSize = styled.dynamic<SwitchSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  return {
    width: Math.round(sizing.square * 1.9),
    height: sizing.square,
    minHeight:
      process.env.THESTRALUI_TARGET === 'web' && sizing.square < 24
        ? `${sizing.square}px touchable:24px`
        : sizing.square,
    // Reserve the space once so margin collapse cannot shrink the gap between
    // block siblings. Centre the track inside the space reserved for its 24px
    // press target, plus the half pixel needed at each edge for hit-test rounding.
    ...(isWeb &&
      sizing.square < 24 && {
        marginBottom: 25 - sizing.square,
        top: (25 - sizing.square) / 2,
      }),
  }
})

// the thumb insets by the track's 2px padding on every side
const getSwitchThumbSize = styled.dynamic<SwitchSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  const side = sizing.square - THUMB_INSET * 2
  return {
    width: side,
    height: side,
  }
})

export const SwitchFrame = styled(SwitchBehaviorFrame, {
  displayName: 'Switch',
  borderRadius: 1000,
  padding: THUMB_INSET,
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
  borderRadius: 1000,
  boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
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
