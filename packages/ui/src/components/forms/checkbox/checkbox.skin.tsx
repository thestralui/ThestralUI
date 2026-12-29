'use client'

import { compactTarget } from '../../../../../core/src/geometry/compact-target'
import { cloneElement, isValidElement, type ReactNode } from 'react'
import { nativeControlTarget } from '../../native-control-target'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { Checkbox as CheckboxBehavior, CheckboxStyledContext } from './index'
import { type ComponentSize, type GetProps } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isWeb } from '../../../runtime/environment'
import { resolveSizing } from '../../../styling/resolveSizing'
import { style } from '../../../styling/style'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'

export type CheckboxSize = ComponentSize | boolean

// the box reads as a control next to its label: the ladder's square
// derivation at the rung's radius. RadioGroup.tsx and Switch.tsx use the same
// heights so the three read as one weight at one size
const getCheckboxSize = styled.dynamic<CheckboxSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  const target = isWeb && compactTarget(sizing.square)
  return {
    width: sizing.square,
    height: sizing.square,
    borderRadius: sizing.radius,
    ...(target && {
      marginHorizontal: target.inlineInset,
      marginVertical: target.blockInset,
    }),
  }
})

// Only the standard, single-glyph indicator inherits a size. Preserve
// explicit icon sizes and arbitrary custom indicator content.
function sizeIndicator(children: ReactNode, width: unknown) {
  if (
    typeof width !== 'number' ||
    !isValidElement<{ children?: ReactNode }>(children) ||
    children.type !== CheckboxIndicator
  )
    return children
  const icon = children.props.children
  if (
    !isValidElement<{ size?: number }>(icon) ||
    typeof icon.type === 'string' ||
    icon.props.size != null
  )
    return children
  return cloneElement(
    children,
    undefined,
    cloneElement(icon, { size: Math.max(1, Math.floor(width * 0.75)) })
  )
}

const CheckboxControl = nativeControlTarget.host
  ? createStyledHOC(CheckboxBehavior, function CheckboxControl(props, ref) {
      const context = CheckboxStyledContext.useStyledContext()
      const frame: GetProps<typeof CheckboxBehavior> = props
      const layers: unknown[] = [frame.style]
      const width = frame.width ?? Object.assign({}, ...layers.flat(Infinity)).width
      // Keep the behavior mounted when the native mode or indicator changes.
      return (
        <CheckboxStyledContext.Provider {...context} Indicator={ControlSymbol}>
          <CheckboxBehavior
            backgroundColor="background press:background-press disabled:background/45"
            {...(!props.asChild && nativeControlTarget.host)}
            {...props}
            ref={ref}
          >
            {sizeIndicator(frame.children, width)}
          </CheckboxBehavior>
        </CheckboxStyledContext.Provider>
      )
    })
  : CheckboxBehavior

const checkboxBorder =
  'border-color hover:border-color-hover press:border-color-press disabled:border-color-disabled'

const checkedEdge = isWeb ? style({ borderColor: checkboxBorder }) : undefined

const DrawnCheckbox = styled(CheckboxControl, {
  displayName: 'Checkbox',
  ...(process.env.THESTRALUI_TARGET === 'web' && {
    minWidth: 'touchable:24px',
    minHeight: 'touchable:24px',
  }),
  // checked swaps the whole frame onto the brand theme, so the fill, the border
  // and the check glyph (icons read theme.color, they do not inherit CSS color)
  // all move together. the same convention drives Switch and ToggleGroup.Item.
  activeTheme: 'brand',
  alignItems: 'center',
  justifyContent: 'center',
  // On mobile resolve the token inside the behavior, after its checked
  // theme is active. The compact host itself has the parent surface theme.
  ...(!nativeControlTarget.host && {
    backgroundColor: 'background press:background-press disabled:background/45',
  }),
  borderColor: isWeb
    ? 'border-color dark:hover:border-color-hover dark:press:border-color disabled:border-color-disabled dark:disabled:border-color-disabled'
    : checkboxBorder,
  borderWidth: 1,
  // Selection inverts the theme. Keep the mauve ring on the page
  // side of the border so the two strokes remain distinct.
  outlineColor: isWeb
    ? 'focus-visible:color-mix(in srgb, outline-color 49%, border-color-disabled) dark:focus-visible:outline-color disabled:border-color-disabled'
    : 'focus-visible:outline-color disabled:border-color-disabled',
  ...(isWeb && { outlineOffset: 'focus-visible:1px' }),
  outlineStyle: 'focus-visible:solid',
  outlineWidth: 'focus-visible:2px',
  variants: {
    size: getCheckboxSize,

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

// Preserve the authored frame before styled() adds the compact glyph skin.
// The selected fill already identifies the box, so retain its original border
// unless a caller supplied a style or a different border.
export const CheckboxFrame =
  nativeControlTarget.host || isWeb
    ? createStyledHOC(
        DrawnCheckbox,
        (props, ref) => (
          <DrawnCheckbox
            {...(isWeb &&
              !props.borderColor &&
              !('boc' in props) &&
              !props.style && {
                activeStyle: checkedEdge,
              })}
            {...props}
            {...(!isWeb && { _nativeLayout: props })}
            ref={ref}
          />
        ),
        { disableTheme: true }
      )
    : DrawnCheckbox

export const CheckboxIndicator = styled(CheckboxBehavior.Indicator, {
  displayName: 'CheckboxIndicator',
  alignItems: 'center',
  justifyContent: 'center',
})

export const Checkbox = withStaticProperties(CheckboxFrame, {
  Indicator: CheckboxIndicator,
})

export type CheckboxProps = GetProps<typeof Checkbox>
