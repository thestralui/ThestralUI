'use client'

// Styled ToggleGroup = the unstyled @thestralui/ui ToggleGroup behavior + the
// default v2-look skin on its Item (theme palette, border, hover/press/focus
// color styling, the default active appearance) and the size table: a minimum
// hit target that can grow with its label.
// Single skin definition; the shadcn registry item is generated from this file.
import { nativeControlTarget } from '../../native-control-target'
import {
  type ComponentSize,
  type GetProps,
  type ThestralUIElement,
} from '../../../styling/types/types'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { isWeb } from '../../../runtime/environment'
import { resolveSizing } from '../../../styling/resolveSizing'
import { style } from '../../../styling/style'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { ToggleGroup as UiToggleGroup } from './index'
import type * as React from 'react'

export type ToggleGroupSize = ComponentSize | boolean

export const ToggleGroupItem = styled(UiToggleGroup.Item, {
  displayName: 'ToggleGroupItem',
  minWidth: 0,
  maxWidth: '100%',
  ...nativeControlTarget.minimumFrame,
  // "on" swaps the item onto the brand theme rather than recoloring its
  // background, so the fill, the border and the icon (icons read theme.color,
  // they do not inherit CSS color) move together. Checkbox and Switch do the same.
  activeTheme: 'brand',
  // The skin's outer theme has already resolved the resting surface when
  // the behavior applies the active theme. Resolve its fill there as well.
  ...(process.env.THESTRALUI_TARGET === 'native' && {
    activeStyle: style({ backgroundColor: 'background' }),
  }),
  backgroundColor:
    'background hover:background-hover press:background-press disabled:background/45',
  borderColor:
    'border-color hover:border-color-hover press:border-color-press disabled:border-color-disabled',
  borderWidth: 1,
  paddingInline: '2',
  // A selected neighbor can invert the adjacent surface. Clear both
  // one-pixel borders before drawing the shared keyboard ring.
  outlineColor: isWeb
    ? 'focus-visible:color-mix(in srgb, outline-color 49%, border-color-disabled) disabled:border-color-disabled'
    : 'focus-visible:outline-color disabled:border-color-disabled',
  outlineWidth: 'focus-visible:2px',
  ...(isWeb && { outlineOffset: 'focus-visible:2px' }),
  outlineStyle: 'focus-visible:solid',
  zIndex: 'focus-visible:10',
  variants: {
    size: styled.dynamic<ToggleGroupSize>((value, env) => {
      const sizing = resolveSizing(value, env)
      if (!sizing) return
      const dimension = Math.max(nativeControlTarget.minimum, sizing.height + 2)
      const borderRadius = sizing.radius
      // Keep a 24px icon inside the two borders. Wider labels can grow.
      const iconInset = Math.max(0, (sizing.height - 24) / 2)
      return {
        minWidth: dimension,
        minHeight: dimension,
        borderRadius,
        paddingInline: iconInset < 8 ? iconInset : '2',
      }
    }),
  } as const,
  defaultVariants: {
    size: true,
  },
})

// see Dialog.tsx: withStaticProperties assigns in place, so composing onto
// UiToggleGroup would rewrite @thestralui/ui's own ToggleGroup.Item for every consumer
// of the unstyled package.
const ToggleGroupRoot = createRefComponent<
  ThestralUIElement,
  React.ComponentProps<typeof UiToggleGroup>
>(function ToggleGroup(props, ref) {
  return <UiToggleGroup {...props} ref={ref} />
})

export const ToggleGroup = withStaticProperties(ToggleGroupRoot, {
  Item: ToggleGroupItem,
})

export type ToggleGroupItemProps = GetProps<typeof ToggleGroupItem>
