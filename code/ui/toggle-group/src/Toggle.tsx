import { ButtonNestingContext } from '@thestralui/stacks'
import { createRefComponent } from '@thestralui/compose-refs'
import { composeEventHandlers } from '@thestralui/helpers'
import { useControllableState } from '@thestralui/use-controllable-state'
import type { GetProps, StylePiece, ThestralUIElement } from '@thestralui/web'
import { isWeb, styled, View } from '@thestralui/web'
import * as React from 'react'
import { context } from './context'

/* -------------------------------------------------------------------------------------------------
 * Toggle
 * -----------------------------------------------------------------------------------------------*/

const NAME = 'Toggle'

// Unstyled Toggle behavior frame: structural layout, the native button
// render, and focus reset only. Hit-target dimensions live in the thestralui skin
// (code/ui/thestralui/src/components/ToggleGroup.tsx). All theme decoration
// (palette, border, hover/press/focus color styling) and the default "active"
// appearance live there too. The frame still emits the discrete state
// (aria-pressed / data-state) via the Toggle component below; the skins can
// supply a plain style prop object that is applied while active.
export const ToggleFrame = styled(View, {
  displayName: NAME,
  render: 'button',
  ...(isWeb && { type: 'button' }),
  context,
  alignItems: 'center',
  justifyContent: 'center',

  variants: {
    defaultActiveStyle: {
      true: {},
    },
  } as const,
})

type ToggleFrameProps = GetProps<typeof ToggleFrame>

export type ToggleActiveProps = {
  activeStyle?: StylePiece | null
  activeTheme?: string | null
}

type ToggleItemExtraProps = ToggleActiveProps & {
  orientation?: 'horizontal' | 'vertical'
  defaultValue?: string
  disabled?: boolean
  active?: boolean
  defaultActive?: boolean
  onActiveChange?(active: boolean): void
}

export type ToggleProps = ToggleFrameProps & ToggleItemExtraProps

export const Toggle = createRefComponent<ThestralUIElement, ToggleProps>(
  function Toggle(props, forwardedRef) {
    const {
      active: activeProp,
      activeStyle,
      defaultActive = false,
      onActiveChange,
      activeTheme,
      ...buttonProps
    } = props

    const [active = false, setActive] = useControllableState({
      prop: activeProp,
      onChange: onActiveChange,
      defaultProp: defaultActive,
    })

    return (
      <ToggleFrame
        theme={active ? (activeTheme ?? null) : null}
        aria-pressed={active}
        data-state={active ? 'on' : 'off'}
        data-disabled={props.disabled ? '' : undefined}
        {...(active && !activeStyle && { defaultActiveStyle: true })}
        {...buttonProps}
        style={[buttonProps.style, active && activeStyle]}
        ref={forwardedRef}
        onPress={composeEventHandlers(props.onPress ?? undefined, () => {
          if (!props.disabled) {
            setActive((prev) => !prev)
          }
        })}
      >
        {isWeb &&
        !buttonProps.asChild &&
        (buttonProps.render == null || buttonProps.render === 'button') ? (
          <ButtonNestingContext.Provider value>
            {buttonProps.children}
          </ButtonNestingContext.Provider>
        ) : (
          buttonProps.children
        )}
      </ToggleFrame>
    )
  }
)

/* ---------------------------------------------------------------------------------------------- */
