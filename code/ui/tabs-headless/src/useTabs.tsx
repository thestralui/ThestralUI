import { isWeb } from '@thestralui/constants'
import { useControllableState } from '@thestralui/use-controllable-state'
import { useDirection } from '@thestralui/use-direction'
import * as React from 'react'

const web = process.env.THESTRALUI_TARGET === 'web' || isWeb

export type TabsActivationMode = 'automatic' | 'manual'
export type TabsOrientation = 'horizontal' | 'vertical'
export type Direction = 'ltr' | 'rtl'

// the skinned Tabs and any headless consumer must derive the same ids, or
// aria-controls / aria-labelledby stop pointing at each other
// Native label references split on commas and whitespace. Encode percent
// signs too, so an authored "%2C" cannot alias an actual comma.
function tabIdPart(value: string) {
  return value.replace(/[%,\s]/g, encodeURIComponent)
}

export function makeTriggerId(baseId: string, value: string) {
  return `${baseId}-trigger-${tabIdPart(value)}`
}

export function makeContentId(baseId: string, value: string) {
  return `${baseId}-content-${tabIdPart(value)}`
}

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

// -------------------------------------------------------------------------------------------------
// useTab - an individual trigger
// -------------------------------------------------------------------------------------------------

/** Pointer and cancellation fields used by headless tab handlers. */
export type TabPressEvent = {
  nativeEvent?: unknown
  button?: number
  ctrlKey?: boolean
  defaultPrevented?: boolean
  isDefaultPrevented?: () => boolean
  isCanceled?: boolean
}

export interface UseTabProps {
  baseId: string
  /** The value this trigger selects. */
  value: string
  /** The currently selected value. */
  selectedValue?: string
  disabled?: boolean
  activationMode?: TabsActivationMode
  onChange: (value: string) => void
  /** Disable when an enclosing roving focus group owns keyboard navigation. */
  keyboardNavigation?: boolean
  dir?: Direction
}

function ignoreActivation(event: unknown) {
  const press = event as TabPressEvent | undefined
  if (press?.defaultPrevented || press?.isCanceled || press?.isDefaultPrevented?.()) {
    return true
  }
  const target = (event as { currentTarget?: Element } | undefined)?.currentTarget
  return (
    web && target?.closest?.('[role="tablist"]')?.getAttribute('aria-disabled') === 'true'
  )
}

function enabledTabs(list: Element) {
  return Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
    (tab) =>
      tab.closest('[role="tablist"]') === list &&
      !tab.matches(':disabled,[aria-disabled="true"],[hidden]')
  )
}

function syncTabStop(tab: HTMLElement | null) {
  const list = tab?.closest('[role="tablist"]')
  if (!list) return
  const tabs = enabledTabs(list)
  const active =
    tabs.find((item) => item.getAttribute('aria-selected') === 'true') ?? tabs[0]
  for (const item of tabs) item.tabIndex = item === active ? 0 : -1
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
  const list = event.currentTarget.closest('[role="tablist"]')
  if (!list) return
  const vertical = list.getAttribute('aria-orientation') === 'vertical'
  const { key } = event
  const next = vertical ? 'ArrowDown' : 'ArrowRight'
  const previous = vertical ? 'ArrowUp' : 'ArrowLeft'
  if (key !== next && key !== previous && key !== 'Home' && key !== 'End') return
  const tabs = enabledTabs(list)
  const index = tabs.findIndex((tab) => tab === event.currentTarget)
  if (!tabs.length) return
  // A disabled item can retain focus. Find its previous enabled sibling in
  // document order before calculating the next stop.
  const preceding =
    index < 0
      ? tabs.filter((tab) => tab.compareDocumentPosition(event.currentTarget) & 4).length
      : index
  const rtl =
    (list.ownerDocument.defaultView?.getComputedStyle(list).direction ?? dir) === 'rtl'
  const delta = (key === next ? 1 : -1) * (!vertical && rtl ? -1 : 1)
  const target =
    key === 'Home'
      ? 0
      : key === 'End'
        ? tabs.length - 1
        : (preceding + (index < 0 && delta > 0 ? 0 : delta) + tabs.length) % tabs.length
  event.preventDefault()
  tabs[target].focus()
}

export function useTab(props: UseTabProps) {
  const {
    baseId,
    value,
    selectedValue,
    disabled = false,
    activationMode = 'automatic',
    onChange,
    keyboardNavigation = true,
    dir,
  } = props

  const isSelected = value === selectedValue
  const canSelect = !disabled && !isSelected
  const requested = React.useRef(false)
  React.useLayoutEffect(() => {
    requested.current = false
  })
  function requestSelection() {
    if (!canSelect || requested.current) return
    requested.current = true
    queueMicrotask(() => {
      requested.current = false
    })
    onChange(value)
  }
  const triggerId = makeTriggerId(baseId, value)
  const contentId = makeContentId(baseId, value)

  const pressing = React.useRef(false)
  // A pointer press focuses before its cancelable click. Clear the intent
  // after this browser turn if the press never moved focus.
  const hostState: Record<string, unknown> = {}
  if (web) {
    hostState.onMouseDownCapture = () => {
      pressing.current = true
      window.setTimeout(() => {
        pressing.current = false
      }, 0)
    }
    if (disabled) hostState['aria-disabled'] = true
  }

  return {
    isSelected,
    triggerId,
    contentId,
    tabProps: {
      role: 'tab' as const,
      id: triggerId,
      'aria-selected': isSelected,
      ...hostState,
      'aria-controls': contentId,
      'data-state': isSelected ? ('active' as const) : ('inactive' as const),
      'data-disabled': disabled ? ('' as const) : undefined,
      disabled,
      onPress: (event?: TabPressEvent) => {
        // ignore secondary and ctrl-clicks on web; native has no such notion
        const modifiers = event as React.MouseEvent | undefined
        const isPrimaryPointer =
          !web ||
          ((event?.button ?? 0) === 0 &&
            !event?.ctrlKey &&
            !modifiers?.shiftKey &&
            !modifiers?.altKey &&
            !modifiers?.metaKey)
        if (canSelect && isPrimaryPointer && !ignoreActivation(event)) {
          requestSelection()
        }
      },
      ...(web && {
        ...(keyboardNavigation && {
          tabIndex: !disabled && isSelected ? (0 as const) : (-1 as const),
          ref: (node: unknown) => syncTabStop(node as HTMLElement | null),
        }),
        onKeyDown: (event: React.KeyboardEvent | { nativeEvent: unknown }) => {
          if (!('key' in event) || ignoreActivation(event)) return
          if (keyboardNavigation) moveFocus(event, dir)
          if (!disabled && [' ', 'Enter'].includes(event.key)) {
            // Enter already dispatches a cancelable click for a real anchor.
            if (event.key === 'Enter' && event.currentTarget?.matches?.('a[href]')) return
            const host = event.currentTarget as HTMLElement
            if (host?.isConnected && typeof host.click === 'function') {
              // Both headless and styled tabs map presses to the host click.
              // A nested control owns its own keyboard activation.
              if (event.target !== host) return
              host.click()
            } else requestSelection()
            event.preventDefault()
          }
        },
        onFocus: (event?: unknown) => {
          if (pressing.current) return
          if (canSelect && activationMode !== 'manual' && !ignoreActivation(event)) {
            requestSelection()
          }
        },
      }),
    },
  }
}

// -------------------------------------------------------------------------------------------------
// useTabContent - a content panel
// -------------------------------------------------------------------------------------------------

export interface UseTabContentProps {
  baseId: string
  /** The value that selects this content. */
  value: string
  /** The currently selected value. */
  selectedValue?: string
  orientation?: TabsOrientation
  /** Mounts the content even when its value is not selected. */
  forceMount?: boolean
}

export function useTabContent(props: UseTabContentProps) {
  const { baseId, value, selectedValue, orientation = 'horizontal', forceMount } = props

  const isSelected = value === selectedValue
  const shouldMount = !!forceMount || isSelected

  return {
    isSelected,
    shouldMount,
    contentProps: {
      role: 'tabpanel' as const,
      id: makeContentId(baseId, value),
      'aria-labelledby': makeTriggerId(baseId, value),
      'data-state': isSelected ? ('active' as const) : ('inactive' as const),
      'data-orientation': orientation,
      hidden: !isSelected,
      // A focusable native panel groups its children into one accessibility element.
      tabIndex: web ? 0 : -1,
    },
  }
}
