import { syncTabStop, focusTab } from '../../../runtime/ports/tab-focus'
import {
  hasModifier,
  useTabActivation,
  tabContent,
  type UseTabContentProps,
  type Direction,
  type TabsOrientation,
  type TabsActivationMode,
  type UseTabProps,
} from './tab-trigger'
import { isWeb } from '../../../runtime/environment'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import * as React from 'react'

export {
  type Direction,
  type TabsOrientation,
  type TabsActivationMode,
  type TabPressEvent,
  type UseTabProps,
  type UseTabContentProps,
} from './tab-trigger'

const web = process.env.THESTRALUI_TARGET === 'web' || isWeb

// -------------------------------------------------------------------------------------------------
// useTabs - root controller
// -------------------------------------------------------------------------------------------------

export interface UseTabsProps {
  /** The value for the selected tab, if controlled */
  value?: string
  /** The value of the tab to select by default, if uncontrolled */
  defaultValue?: string
  /** A function called when a new tab is selected */
  onValueChange?: (value: string) => void
  /**
   * The orientation the tabs are laid out.
   * @defaultValue horizontal
   */
  orientation?: TabsOrientation
  /** The direction of navigation between tab triggers. */
  dir?: Direction
  /**
   * Whether a tab is activated automatically (on focus) or manually (on press/enter).
   * Automatic activation is web-only; native always activates manually.
   * @defaultValue automatic
   */
  activationMode?: TabsActivationMode
}

export function useTabs(props: UseTabsProps = {}) {
  const {
    value: valueProp,
    onValueChange,
    defaultValue,
    orientation = 'horizontal',
    dir,
    activationMode = 'automatic',
  } = props

  const directionOverride = useDirection(dir, null)
  // Drawn mobile tabs need the device direction. System tabs and web hosts
  // inherit from their parent unless the caller or provider sets an override.
  const direction = useDirection(dir, web ? 'ltr' : undefined)
  const baseId = React.useId()

  const [value, setValue] = useControllableState({
    prop: valueProp,
    onChange: onValueChange,
    defaultProp: defaultValue ?? '',
  })

  // triggers report their presence so consumers can re-measure when the set changes
  const [triggersCount, setTriggersCount] = React.useState(0)
  const registerTrigger = React.useCallback(
    () => setTriggersCount((count) => count + 1),
    []
  )
  const unregisterTrigger = React.useCallback(
    () => setTriggersCount((count) => count - 1),
    []
  )

  return {
    value,
    setValue,
    baseId,
    direction,
    directionOverride,
    orientation,
    activationMode,
    triggersCount,
    registerTrigger,
    unregisterTrigger,
    tabsProps: {
      'data-orientation': orientation,
    },
  }
}

// -------------------------------------------------------------------------------------------------
// useTabsList - the tablist container
// -------------------------------------------------------------------------------------------------

export interface UseTabsListProps {
  orientation?: TabsOrientation
  /** Disables every trigger in the list. */
  disabled?: boolean
}

export function useTabsList(props: UseTabsListProps) {
  const { orientation = 'horizontal', disabled } = props

  return {
    listProps: {
      role: 'tablist' as const,
      'aria-orientation': orientation,
      'aria-disabled': disabled || undefined,
      'data-orientation': orientation,
      ...(!web && disabled && { pointerEvents: 'none' as const }),
      'data-disabled': disabled ? ('' as const) : undefined,
    },
  }
}

const navigation = {
  moveFocus(event: React.KeyboardEvent, dir?: Direction) {
    if (hasModifier(event)) return
    const { key } = event
    focusTab(event, dir, (vertical) => {
      if (key === 'Home' || key === 'End') return key
      if (key === (vertical ? 'ArrowDown' : 'ArrowRight')) return 1
      if (key === (vertical ? 'ArrowUp' : 'ArrowLeft')) return -1
      return 0
    })
  },
  props: (active: boolean) => ({
    tabIndex: active ? (0 as const) : (-1 as const),
    ref: (node: unknown) => syncTabStop(node),
  }),
}

export function useTab(props: UseTabProps) {
  return useTabActivation(
    web,
    props,
    props.keyboardNavigation === false ? undefined : navigation
  )
}

export function useTabContent(props: UseTabContentProps) {
  return tabContent(web, props)
}
