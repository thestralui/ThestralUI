import { syncTabStop, tabList } from '../../../runtime/ports/tab-focus'
import {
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
  makeTriggerId,
  makeContentId,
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
  const { orientation = 'horizontal', disabled = false } = props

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

function moveFocus(event: React.KeyboardEvent, dir?: Direction) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  const list = tabList(event.currentTarget)
  if (!list) return
  const { vertical } = list
  const { key } = event
  const next = vertical ? 'ArrowDown' : 'ArrowRight'
  const previous = vertical ? 'ArrowUp' : 'ArrowLeft'
  if (key !== next && key !== previous && key !== 'Home' && key !== 'End') return
  const order = list.order(dir)
  if (!order) return
  const { count, index, preceding, rtl } = order
  const delta = (key === next ? 1 : -1) * (!vertical && rtl ? -1 : 1)
  const target =
    key === 'Home'
      ? 0
      : key === 'End'
        ? count - 1
        : (preceding + (index < 0 && delta > 0 ? 0 : delta) + count) % count
  event.preventDefault()
  order.focus(target)
}

const navigation = {
  moveFocus,
  props: (active: boolean) => ({
    tabIndex: active ? (0 as const) : (-1 as const),
    ref: (node: unknown) => syncTabStop(node),
  }),
}

export function useTab(props: UseTabProps) {
  const { keyboardNavigation = true } = props
  return useTabActivation(web, props, keyboardNavigation ? navigation : undefined)
}

export function useTabContent(props: UseTabContentProps) {
  return tabContent(web, props)
}
