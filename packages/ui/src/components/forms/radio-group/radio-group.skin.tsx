'use client'

import { nativeControlTarget } from '../../native-control-target'
import { type ComponentSize, type GetProps } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { resolveSizing } from '../../../styling/resolveSizing'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { RadioGroup as RadioGroupBehavior } from './index'

export type RadioGroupSize = ComponentSize | boolean

// a radio reads as a control next to its label, so it matches the checkbox
// square and the switch track height rather than the icon square
const getRadioSize = styled.dynamic<RadioGroupSize>((val, env) => {
  if (val === false) return
  // Older callers can still pass pixel lengths or token strings at runtime.
  if (typeof val === 'number' && Number.isFinite(val) && val > 0)
    return { width: val, height: val }
  const sizing = resolveSizing(val, env) ?? resolveSizing(true, env)
  if (!sizing) return
  return {
    width: sizing.square,
    height: sizing.square,
  }
})

export const RadioGroupFrame = styled(RadioGroupBehavior, {
  displayName: 'RadioGroup',
})

const radioMetrics = { ring: 1, dot: '50%', circularRadius: 1000 } as const

const surface =
  'background hover:background-hover press:background-press disabled:background/45'

const RadioItemControl = nativeControlTarget.host
  ? createStyledHOC(RadioGroupBehavior.Item, (props, ref) => (
      <RadioGroupBehavior.Item
        backgroundColor={surface}
        {...(!props.asChild && nativeControlTarget.host)}
        {...props}
        ref={ref}
      />
    ))
  : RadioGroupBehavior.Item

const DrawnRadioItem = styled(RadioItemControl, {
  displayName: 'RadioGroupItem',
  // Adjacent desktop radios need space for their expanded hit areas.
  ...(process.env.THESTRALUI_TARGET === 'web' && { minWidth: 24, minHeight: 24 }),
  // selected swaps the whole item onto the brand theme, the same convention
  // Checkbox, Switch and ToggleGroup.Item use, so the four read as one family
  activeTheme: 'brand',
  alignItems: 'center',
  justifyContent: 'center',
  // Compact hosts resolve outside the checked theme. Resolve the surface
  // alongside the indicator in the behavior instead.
  ...(!nativeControlTarget.host && { backgroundColor: surface }),
  borderColor: 'color-10 hover:color-10 press:color-10 disabled:border-color-disabled',
  borderRadius: radioMetrics.circularRadius,
  borderWidth: radioMetrics.ring,
  // Selection inverts the theme. Keep the mauve ring on the page
  // side of the border so the two strokes remain distinct.
  outlineColor: isWeb
    ? 'focus-visible:color-mix(in srgb, outline-color 44%, border-color-disabled) dark:focus-visible:outline-color disabled:border-color-disabled'
    : 'focus-visible:outline-color disabled:border-color-disabled',
  ...(isWeb && { outlineOffset: 'focus-visible:1px' }),
  outlineStyle: 'focus-visible:solid',
  outlineWidth: 'focus-visible:2px',
  variants: {
    size: getRadioSize,

    disabled: {
      true: {
        cursor: 'not-allowed',
      },
    },
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

// Platform radios use the caller's layout before the drawn skin adds its
// dimensions. The HTML label already reserves the full pointer target.
export const RadioGroupItem =
  nativeControlTarget.host || process.env.THESTRALUI_TARGET === 'web'
    ? createStyledHOC(
        DrawnRadioItem,
        (props, ref) => (
          <DrawnRadioItem {...props} {...{ _nativeLayout: props }} ref={ref} />
        ),
        { disableTheme: true }
      )
    : DrawnRadioItem

export const RadioGroupIndicator = styled(RadioGroupBehavior.Indicator, {
  displayName: 'RadioGroupIndicator',
  width: radioMetrics.dot,
  height: radioMetrics.dot,
  borderRadius: radioMetrics.circularRadius,
  backgroundColor: 'color',
})

export const RadioGroup = withStaticProperties(RadioGroupFrame, {
  Item: RadioGroupItem,
  Indicator: RadioGroupIndicator,
})

export type RadioGroupProps = GetProps<typeof RadioGroup>
