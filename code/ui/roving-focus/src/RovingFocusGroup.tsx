import { createCollection } from '@thestralui/collection'
import { isWeb } from '@thestralui/constants'
import {
  View,
  createChangeEventDetails,
  createStyledContext,
  useEvent,
  createRefComponent,
  type GetRef,
  type ThestralUIChangeEventDetails,
} from '@thestralui/core'
import { composeEventHandlers, withStaticProperties } from '@thestralui/helpers'
import { useControllableState } from '@thestralui/use-controllable-state'
import { useDirection } from '@thestralui/use-direction'
import * as React from 'react'
import { flushSync } from 'react-dom'

/* -----------------------------------------------------------------------------------------------*/

type RovingFocusGroupImplElement = GetRef<typeof View>
type PrimitiveDivProps = React.ComponentPropsWithoutRef<typeof View>
export type RovingFocusChangeDetails = ThestralUIChangeEventDetails<
  'keyboard' | 'trigger-focus' | 'focus-out',
  React.KeyboardEvent | React.MouseEvent | React.FocusEvent
>

export type RovingFocusEntryDetails = ThestralUIChangeEventDetails<
  'trigger-focus',
  React.FocusEvent
>

interface RovingFocusGroupImplProps
  extends Omit<PrimitiveDivProps, 'dir'>, RovingFocusGroupOptions {
  currentTabStopId?: string | null
  defaultCurrentTabStopId?: string
  onCurrentTabStopIdChange?: (
    tabStopId: string | null,
    details: RovingFocusChangeDetails
  ) => void
  onEntryFocus?: (details: RovingFocusEntryDetails) => void
}

const RovingFocusGroupImpl = createRefComponent<
  RovingFocusGroupImplElement,
  ScopedProps<RovingFocusGroupImplProps>
>((props: ScopedProps<RovingFocusGroupImplProps>, forwardedRef) => {
  const {
    __scopeRovingFocusGroup,
    orientation,
    loop = false,
    dir,
    currentTabStopId: currentTabStopIdProp,
    defaultCurrentTabStopId,
    onCurrentTabStopIdChange,
    onEntryFocus,
    asChild,
    ...groupProps
  } = props
  const direction = useDirection(dir)
  const [currentTabStopId = null, setCurrentTabStopId] = useControllableState<
    string | null,
    RovingFocusChangeDetails
  >({
    prop: currentTabStopIdProp,
    defaultProp: defaultCurrentTabStopId ?? null,
    onChange: (tabStopId, details) => {
      if (details) onCurrentTabStopIdChange?.(tabStopId, details)
    },
  })
  const [isTabbingBackOut, setIsTabbingBackOut] = React.useState(false)
  const getItems = useCollection(__scopeRovingFocusGroup || ROVING_FOCUS_GROUP_CONTEXT)
  const focusedItem = React.useRef<HTMLElement | null>(null)
  const restoreMissingItem = useEvent(() => {
    const previous = focusedItem.current
    if (!previous || previous.isConnected) return
    focusedItem.current = null
    const doc = previous.ownerDocument
    if (doc.activeElement && doc.activeElement !== doc.body) return
    focusFirst(getItems().filter((item) => item.focusable))
  })
  React.useLayoutEffect(() => {
    // A group owner can choose a more specific neighbor in its own removal
    // cleanup. Run the fallback only once those callbacks have had their turn.
    if (focusedItem.current && !focusedItem.current.isConnected)
      queueMicrotask(restoreMissingItem)
  })
  const pendingFocusDetailsRef = React.useRef<RovingFocusChangeDetails | null>(null)
  // Only expose the entry stop once it can forward focus to registered items.
  const [focusableItemsCount, changeFocusableCount] = React.useReducer(
    (count: number, delta: number) => count + delta,
    0
  )

  return (
    <RovingFocusProvider
      scope={__scopeRovingFocusGroup}
      orientation={orientation}
      dir={direction}
      loop={loop}
      currentTabStopId={currentTabStopId}
      onItemFocus={useEvent((tabStopId, event) => {
        focusedItem.current = event.currentTarget as HTMLElement
        if (tabStopId === currentTabStopId) return
        const details =
          pendingFocusDetailsRef.current ??
          createChangeEventDetails('trigger-focus', event, event.currentTarget)
        pendingFocusDetailsRef.current = null
        setCurrentTabStopId(tabStopId, details)
      })}
      pendingFocusDetails={pendingFocusDetailsRef}
      // commit before the browser moves focus: when keydown is dispatched from script
      // (e.g. Playwright's Firefox) no microtask runs before that default action
      onItemShiftTab={useEvent(() => flushSync(() => setIsTabbingBackOut(true)))}
      changeFocusableCount={changeFocusableCount}
    >
      <View
        asChild={asChild}
        tabIndex={isTabbingBackOut || !focusableItemsCount ? -1 : 0}
        data-orientation={orientation}
        {...groupProps}
        ref={forwardedRef}
        outlineStyle="none"
        onFocus={composeEventHandlers(props.onFocus, (event) => {
          if (event.target === event.currentTarget && !isTabbingBackOut) {
            const details = createChangeEventDetails(
              'trigger-focus',
              event,
              event.currentTarget
            )
            onEntryFocus?.(details)

            if (!details.isCanceled) {
              const items = getItems().filter((item) => item.focusable)
              const activeItem = items.find((item) => item.active)
              const currentItem = items.find((item) => item.id === currentTabStopId)
              // The browser has already scrolled to the group if appropriate.
              // Preserve programmatic preventScroll and its focus indication.
              focusFirst([activeItem, currentItem, ...items], { preventScroll: true })
            }
          }
        })}
        onBlur={composeEventHandlers(props.onBlur, (event) => {
          setIsTabbingBackOut(false)
          const group = event.currentTarget as HTMLElement
          if (group.contains(event.relatedTarget as Node | null)) return
          if (event.relatedTarget) focusedItem.current = null
          if (currentTabStopId != null) {
            setCurrentTabStopId(null, createChangeEventDetails('focus-out', event, group))
          }
        })}
      />
    </RovingFocusProvider>
  )
})

/* -------------------------------------------------------------------------------------------------
 * RovingFocusGroupItem
 * -----------------------------------------------------------------------------------------------*/

const ITEM_NAME = 'RovingFocusGroupItem'

type RovingFocusItemElement = GetRef<typeof View>
type PrimitiveSpanProps = React.ComponentPropsWithoutRef<typeof View>
interface RovingFocusItemProps extends PrimitiveSpanProps {
  tabStopId?: string
  active?: boolean
}

const RovingFocusGroupItem = createRefComponent<
  RovingFocusItemElement,
  ScopedProps<RovingFocusItemProps>
>((props: ScopedProps<RovingFocusItemProps>, forwardedRef) => {
  const {
    __scopeRovingFocusGroup,
    active = false,
    tabStopId,
    tabIndex: tabIndexProp,
    ...itemProps
  } = props
  // authored tabindex controls eligibility; the group selects the single tab stop.
  const focusable = Number(tabIndexProp ?? 0) >= 0
  const autoId = React.useId()
  const id = tabStopId || autoId
  const context = useRovingFocusContext(__scopeRovingFocusGroup)
  const isCurrentTabStop = context.currentTabStopId === id
  const tabIndex = focusable && isCurrentTabStop ? 0 : -1
  // The group owns the final tab stop even if a slotted child declares one.
  if (
    itemProps.asChild &&
    React.isValidElement<{ tabIndex?: number }>(itemProps.children) &&
    itemProps.children.props.tabIndex != null
  ) {
    itemProps.children = React.cloneElement(itemProps.children, { tabIndex })
  }
  const collectionScope = __scopeRovingFocusGroup || ROVING_FOCUS_GROUP_CONTEXT
  const getItems = useCollection(collectionScope)
  const pendingMove = React.useRef<HTMLElement | null>(null)

  const { changeFocusableCount } = context

  // An ancestor can disable every item during layout, before the first Tab.
  // Update the group's entry stop in the same commit as the item tab indices.
  React.useLayoutEffect(() => {
    if (focusable) {
      changeFocusableCount(1)
      return () => changeFocusableCount(-1)
    }
  }, [focusable, changeFocusableCount])

  return (
    <Collection.ItemSlot
      scope={collectionScope}
      id={id}
      focusable={focusable}
      active={active}
    >
      <View
        tabIndex={tabIndex}
        data-orientation={context.orientation}
        {...itemProps}
        ref={forwardedRef}
        onMouseDown={composeEventHandlers(props.onMouseDown, (event) => {
          // We prevent focusing non-focusable items on `mousedown`.
          // Even though the item has tabIndex={-1}, that only means take it out of the tab order.
          if (!focusable) event.preventDefault()
          // Safari may not focus a button on click. Request real focus
          // instead of reporting a mousedown as if focus had moved.
          else if (event.button === 0 && event.currentTarget.matches('button')) {
            event.currentTarget.focus({ preventScroll: true })
          }
        })}
        onFocus={composeEventHandlers(props.onFocus, (event) => {
          context.onItemFocus(id, event)
        })}
        {...(isWeb && {
          onKeyDown: composeEventHandlers(
            (props as React.ComponentProps<'span'>).onKeyDown,
            (event) => {
              if (
                event.nativeEvent.isComposing ||
                (event.target as HTMLElement).isContentEditable ||
                (event.target as HTMLElement).closest('input,textarea,select')
              )
                return
              if (event.key === 'Tab' && event.shiftKey) {
                context.onItemShiftTab()
                return
              }

              if (event.target !== event.currentTarget) return

              if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
              const tabList = event.currentTarget.closest('[role="tablist"]')
              const direction =
                tabList?.ownerDocument.defaultView?.getComputedStyle(tabList).direction
              const focusIntent = getFocusIntent(
                event,
                context.orientation,
                direction === 'rtl' || direction === 'ltr' ? direction : context.dir
              )

              if (focusIntent !== undefined) {
                event.preventDefault()
                const ordered = getItems()
                const origin = pendingMove.current ?? event.currentTarget

                if (focusIntent === 'last' || focusIntent === 'prev') ordered.reverse()
                if (focusIntent === 'prev' || focusIntent === 'next') {
                  const next =
                    ordered.findIndex((item) => item.ref.current === origin) + 1
                  const before = ordered.splice(0, next)
                  if (context.loop) ordered.push(...before)
                }

                /**
                 * Imperative focus during keydown is risky so we prevent React's batching updates
                 * to avoid potential bugs. See: https://github.com/facebook/react/issues/20332
                 */
                const details = createChangeEventDetails(
                  'keyboard',
                  event,
                  event.currentTarget
                )
                const candidates = ordered.filter((item) => item.focusable)
                const destination = candidates[0]?.ref.current
                if (!destination) return
                pendingMove.current = destination
                setTimeout(() => {
                  if (pendingMove.current === destination) pendingMove.current = null
                  // drop a move that is stale: when the timer runs late, the user
                  // may already have tabbed away, and focus must not jump back
                  if (activeElement(origin) !== origin) return
                  // Props may have disabled or removed a candidate in the same
                  // keydown. Keep the original direction but recheck eligibility.
                  const live = new Set(
                    getItems()
                      .filter((item) => item.focusable)
                      .map((item) => item.ref.current)
                  )
                  context.pendingFocusDetails.current = details
                  focusFirst(candidates.filter((item) => live.has(item.ref.current)))
                  context.pendingFocusDetails.current = null
                })
              }
            }
          ),
        })}
      />
    </Collection.ItemSlot>
  )
})

RovingFocusGroupItem.displayName = ITEM_NAME

/* -------------------------------------------------------------------------------------------------
 * RovingFocusGroup
 * -----------------------------------------------------------------------------------------------*/

const GROUP_NAME = 'RovingFocusGroup'

type ItemData = { id: string; focusable: boolean; active: boolean }
const [Collection, useCollection] = createCollection<any, ItemData>(GROUP_NAME)

type ScopedProps<P> = P & { __scopeRovingFocusGroup?: string }
// const [createRovingFocusGroupContext, createRovingFocusGroupScope] = createContextScope(
//   GROUP_NAME,
//   [createCollectionScope]
// )

type Orientation = React.AriaAttributes['aria-orientation']
type Direction = 'ltr' | 'rtl'

interface RovingFocusGroupOptions {
  /**
   * The orientation of the group.
   * Mainly so arrow navigation is done accordingly (left & right vs. up & down)
   */
  orientation?: Orientation
  /**
   * The direction of navigation between items.
   */
  dir?: Direction
  /**
   * Whether keyboard navigation should loop around
   * @defaultValue false
   */
  loop?: boolean
}

type RovingContextValue = RovingFocusGroupOptions & {
  currentTabStopId: string | null
  onItemFocus(tabStopId: string, event: React.MouseEvent | React.FocusEvent): void
  pendingFocusDetails: React.RefObject<RovingFocusChangeDetails | null>
  onItemShiftTab(): void
  changeFocusableCount(delta: number): void
}

// const [RovingFocusProvider, useRovingFocusContext] =
//   createRovingFocusGroupContext<RovingContextValue>(GROUP_NAME)

const { Provider: RovingFocusProvider, useStyledContext: useRovingFocusContext } =
  createStyledContext<RovingContextValue>()

type RovingFocusGroupElement = RovingFocusGroupImplElement
interface RovingFocusGroupProps extends RovingFocusGroupImplProps {}

const ROVING_FOCUS_GROUP_CONTEXT = 'RovingFocusGroupContext'

const RovingFocusGroup = withStaticProperties(
  createRefComponent<RovingFocusGroupElement, ScopedProps<RovingFocusGroupProps>>(
    (props: ScopedProps<RovingFocusGroupProps>, forwardedRef) => {
      const scope = props.__scopeRovingFocusGroup || ROVING_FOCUS_GROUP_CONTEXT
      return (
        <Collection.Provider scope={scope}>
          <Collection.Slot scope={scope}>
            <RovingFocusGroupImpl {...props} ref={forwardedRef} />
          </Collection.Slot>
        </Collection.Provider>
      )
    }
  ),
  {
    Item: RovingFocusGroupItem,
  }
)

RovingFocusGroup.displayName = GROUP_NAME

/* -----------------------------------------------------------------------------------------------*/

function getFocusIntent(
  { key }: React.KeyboardEvent,
  orientation?: Orientation,
  dir?: Direction
) {
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowRight':
      if (orientation !== 'vertical') {
        return (key === 'ArrowRight') !== (dir === 'rtl') ? 'next' : 'prev'
      }
      break
    case 'ArrowUp':
    case 'ArrowDown':
      if (orientation !== 'horizontal') return key === 'ArrowUp' ? 'prev' : 'next'
      break
    case 'PageUp':
    case 'Home':
      return 'first'
    case 'PageDown':
    case 'End':
      return 'last'
  }
}

const keyboardFocus: FocusOptions & { focusVisible: boolean } = { focusVisible: true }

function activeElement(node: HTMLElement) {
  return (node.getRootNode() as Document | ShadowRoot).activeElement
}

function focusFirst(
  candidates: ({ ref: React.RefObject<HTMLElement | null> } | undefined)[],
  options: FocusOptions = keyboardFocus
) {
  for (const item of candidates) {
    const candidate = item?.ref.current
    if (
      !candidate ||
      !candidate.isConnected ||
      candidate.closest(
        '[hidden],[inert],[aria-hidden="true"],[aria-disabled="true"],:disabled'
      )
    )
      continue
    const previous = activeElement(candidate)
    if (candidate === previous) return
    candidate.focus(options)
    if (activeElement(candidate) !== previous) return
  }
}

export { RovingFocusGroup, RovingFocusGroupItem }

export type { RovingFocusGroupProps, RovingFocusItemProps }
