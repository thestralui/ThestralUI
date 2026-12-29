import { createChangeEventDetails } from '../../styling/eventDetails'
import { createRefComponent } from '../../runtime/refs/compose-refs'
import { styled } from '../../styling/styled'
import { useComposedRefs } from '../../runtime/refs'
import { View } from '../../styling/View'
import { type ThestralUIElement } from '../../styling/types/types'
import { withStaticProperties } from '../../styling/withStaticProperties'
import { useDirection } from '../../hooks/use-direction'
import { useKeyboardTarget } from '../../runtime/overlay/keyboard'
import * as React from 'react'
import type { RovingFocusGroupProps, RovingFocusItemProps } from './RovingFocusGroup'

type Item = { id: string; focus: () => void; enabled: boolean }
type Scope = {
  items: Map<string, Item>
  axis: string
  rtl: boolean
  loop: boolean
  change: RovingFocusGroupProps['onCurrentTabStopIdChange']
}
const Group = React.createContext<Scope | null>(null)
const ItemFrame = styled(View, { displayName: 'RovingFocusGroupItem' })
const GroupFrame = styled(View, { displayName: 'RovingFocusGroup' })
type Scoped = { __scopeRovingFocusGroup?: string }

const RovingFocusGroupItem = createRefComponent<
  ThestralUIElement,
  RovingFocusItemProps & Scoped
>(
  (
    { active: _active, tabStopId, __scopeRovingFocusGroup, onKeyDown, ...props },
    forwardedRef
  ) => {
    const group = React.useContext(Group)
    const id = React.useId()
    const [host, setHost] = React.useState<ThestralUIElement | null>(null)
    const ref = useComposedRefs(forwardedRef, setHost)
    const enabled =
      Number(props.tabIndex ?? 0) >= 0 &&
      !props.disabled &&
      !props.accessibilityState?.disabled &&
      props['aria-disabled'] !== true &&
      !('inert' in props && props.inert)
    const items = group?.items
    const focus = useKeyboardTarget(
      enabled && group ? host : null,
      group?.axis ?? 'both',
      !!onKeyDown,
      (key) => {
        if (!group || !enabled) return
        let canceled = false
        const event = {
          ...key,
          type: 'keydown',
          target: host,
          currentTarget: host,
          nativeEvent: key,
          get defaultPrevented() {
            return canceled
          },
          preventDefault() {
            canceled = true
          },
        } as unknown as Parameters<NonNullable<RovingFocusItemProps['onKeyDown']>>[0]
        onKeyDown?.(event)
        if (canceled || key.altKey || key.ctrlKey || key.metaKey || key.shiftKey) return
        const horizontal = key.key === 'ArrowLeft' || key.key === 'ArrowRight'
        const vertical = key.key === 'ArrowUp' || key.key === 'ArrowDown'
        if (
          (!horizontal && !vertical) ||
          (horizontal && group.axis === 'vertical') ||
          (vertical && group.axis === 'horizontal')
        )
          return
        const step = horizontal
          ? (key.key === 'ArrowRight') !== group.rtl
            ? 1
            : -1
          : key.key === 'ArrowDown'
            ? 1
            : -1
        const choices = Array.from(group.items).filter(([, item]) => item.enabled)
        const index = choices.findIndex(([key]) => key === id)
        if (index < 0 || choices.length < 2) return
        const next = index + step
        const item =
          choices[group.loop ? (next + choices.length) % choices.length : next]?.[1]
        if (!item) return
        const details = createChangeEventDetails('keyboard', event, event.currentTarget)
        group.change?.(item.id, details)
        if (!details.isCanceled) item.focus()
      }
    )
    const registration = React.useMemo<Item>(
      () => ({ id: tabStopId ?? id, focus, enabled }),
      [tabStopId, id, focus, enabled]
    )
    React.useLayoutEffect(() => {
      items?.set(id, registration)
    }, [items, id, registration])
    React.useLayoutEffect(
      () => () => {
        items?.delete(id)
      },
      [items, id]
    )
    return <ItemFrame {...props} ref={ref} />
  }
)

const RovingFocusGroup = withStaticProperties(
  createRefComponent<ThestralUIElement, RovingFocusGroupProps & Scoped>(
    function RovingFocusGroup(
      {
        __scopeRovingFocusGroup,
        orientation,
        dir,
        loop,
        currentTabStopId: _currentTabStopId,
        defaultCurrentTabStopId: _defaultCurrentTabStopId,
        onCurrentTabStopIdChange,
        onEntryFocus: _onEntryFocus,
        ...props
      },
      ref
    ) {
      const items = React.useRef(new Map<string, Item>()).current
      const rtl = useDirection(dir) === 'rtl'
      const value = React.useMemo(
        () => ({
          items,
          rtl,
          loop: !!loop,
          axis: orientation ?? 'both',
          change: onCurrentTabStopIdChange,
        }),
        [items, rtl, loop, orientation, onCurrentTabStopIdChange]
      )
      return (
        <Group.Provider value={value}>
          <GroupFrame {...props} ref={ref} />
        </Group.Provider>
      )
    }
  ),
  { Item: RovingFocusGroupItem }
)

export { RovingFocusGroup, RovingFocusGroupItem }
export type { RovingFocusGroupProps, RovingFocusItemProps }
