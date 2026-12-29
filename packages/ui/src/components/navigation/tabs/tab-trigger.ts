import { disabledTabList, activateTab } from '../../../runtime/ports/tab-press'
import * as React from 'react'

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

function ignoreActivation(web: boolean, event: unknown) {
  const press = event as TabPressEvent | undefined
  if (press?.defaultPrevented || press?.isCanceled || press?.isDefaultPrevented?.()) {
    return true
  }
  return web && disabledTabList(event)
}

// A standalone trigger supplies its own arrow keys and tab stop. Inside a
// roving group those jobs already belong to the group.
type KeyboardNavigation = {
  props(active: boolean): { tabIndex: 0 | -1; ref: (node: unknown) => void }
  moveFocus(event: React.KeyboardEvent, dir?: Direction): void
}

export function useTabActivation(
  web: boolean,
  props: UseTabProps,
  navigation?: KeyboardNavigation
) {
  const {
    baseId,
    value,
    selectedValue,
    disabled = false,
    activationMode = 'automatic',
    onChange,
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
      setTimeout(() => {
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
        if (canSelect && isPrimaryPointer && !ignoreActivation(web, event)) {
          requestSelection()
        }
      },
      ...(web && {
        ...navigation?.props(!disabled && isSelected),
        onKeyDown: (event: React.KeyboardEvent | { nativeEvent: unknown }) => {
          if (!('key' in event) || ignoreActivation(web, event)) return
          navigation?.moveFocus(event, dir)
          if (!disabled && [' ', 'Enter'].includes(event.key)) {
            if (!activateTab(event, requestSelection)) return
            event.preventDefault()
          }
        },
        onFocus: (event?: unknown) => {
          if (pressing.current) return
          if (canSelect && activationMode !== 'manual' && !ignoreActivation(web, event)) {
            requestSelection()
          }
        },
      }),
    },
  }
}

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

export function tabContent(web: boolean, props: UseTabContentProps) {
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
