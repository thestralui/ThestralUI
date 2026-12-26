import { cloneElement, isValidElement, type ReactNode } from 'react'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { Checkbox as CheckboxBehavior, CheckboxStyledContext } from '@thestralui/checkbox'
import {
  type ComponentSize,
  createStyledHOC,
  type GetProps,
  isWeb,
  resolveSizing,
  styled,
  withStaticProperties,
} from '@thestralui/core'

export type CheckboxSize = ComponentSize | boolean

// the box reads as a control next to its label: the ladder's square
// derivation at the rung's radius. RadioGroup.tsx and Switch.tsx use the same
// heights so the three read as one weight at one size
const getCheckboxSize = styled.dynamic<CheckboxSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  return {
    width: sizing.square,
    height: sizing.square,
    borderRadius: sizing.radius,
    // Keep the 24px press target on-screen. An extra half pixel above and
    // below prevents the next label taking the last row after hit-test rounding.
    ...(isWeb &&
      sizing.square < 24 && {
        marginHorizontal: (24 - sizing.square) / 2,
        marginVertical: (25 - sizing.square) / 2,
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

const DrawnCheckbox = styled(CheckboxControl, {
  displayName: 'Checkbox',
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
  borderColor:
    'border-color hover:border-color-hover press:border-color-press disabled:border-color-disabled',
  borderWidth: 1,
  outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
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
// Both render paths keep the same behavior instance and uncontrolled state.
export const CheckboxFrame = nativeControlTarget.host
  ? createStyledHOC(
      DrawnCheckbox,
      (props, ref) => (
        <DrawnCheckbox {...props} {...{ _nativeLayout: props }} ref={ref} />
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
