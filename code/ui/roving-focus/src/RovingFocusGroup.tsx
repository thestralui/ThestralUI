import { createCollection } from '@thestralui/collection'
import { isWeb } from '@thestralui/constants'
import {
  Slot,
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
  const isClickFocusRef = React.useRef(false)
  const pendingFocusDetailsRef = React.useRef<RovingFocusChangeDetails | null>(null)
  // Only expose the entry stop once it can forward focus to registered items.
  const [focusableItemsCount, changeFocusableCount] = React.useReducer(
    (count: number | null, delta: number) => (count ?? 0) + delta,
    null
  )
  React.useEffect(() => {
    changeFocusableCount(0)
  }, [])

  const Comp = (asChild ? Slot : View) as typeof View

  return (
    <RovingFocusProvider
      scope={__scopeRovingFocusGroup}
      orientation={orientation}
      dir={direction}
      loop={loop}
      currentTabStopId={currentTabStopId}
      onItemFocus={useEvent((tabStopId, event) => {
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
      <Comp
        tabIndex={isTabbingBackOut || !focusableItemsCount ? -1 : 0}
        data-orientation={orientation}
        {...groupProps}
        ref={forwardedRef}
        outlineStyle="none"
        // @ts-ignore
        onMouseDown={composeEventHandlers(props.onMouseDown, () => {
          isClickFocusRef.current = true
        })}
        onFocus={composeEventHandlers(props.onFocus, (event) => {
          // We normally wouldn't need this check, because we already check
          // that the focus is on the current target and not bubbling to it.
          // We do this because Safari doesn't focus buttons when clicked, and
          // instead, the wrapper will get focused and not through a bubbling event.
          const isKeyboardFocus = !isClickFocusRef.current
          if (
            event.target === event.currentTarget &&
            isKeyboardFocus &&
            !isTabbingBackOut
          ) {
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
              focusFirst([activeItem, currentItem, ...items])
            }
          }

          isClickFocusRef.current = false
        })}
        // @ts-ignore
        onBlur={composeEventHandlers((props as any).onBlur, () =>
          setIsTabbingBackOut(false)
        )}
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
  const collectionScope = __scopeRovingFocusGroup || ROVING_FOCUS_GROUP_CONTEXT
  const getItems = useCollection(collectionScope)
  const skipNextFocusRequestRef = React.useRef(false)
  const pendingMove = React.useRef<HTMLElement | null>(null)

  const { changeFocusableCount } = context

  React.useEffect(() => {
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
        tabIndex={focusable && isCurrentTabStop ? 0 : -1}
        data-orientation={context.orientation}
        {...itemProps}
        ref={forwardedRef}
        onMouseDown={composeEventHandlers(props.onMouseDown, (event) => {
          // We prevent focusing non-focusable items on `mousedown`.
          // Even though the item has tabIndex={-1}, that only means take it out of the tab order.
          if (!focusable) event.preventDefault()
          // Safari doesn't focus a button when clicked so we run our logic on mousedown also
          else {
            skipNextFocusRequestRef.current = true
            queueMicrotask(() => {
              skipNextFocusRequestRef.current = false
            })
            context.onItemFocus(id, event)
          }
        })}
        onFocus={composeEventHandlers(props.onFocus, (event) => {
          if (skipNextFocusRequestRef.current) {
            skipNextFocusRequestRef.current = false
            return
          }
          context.onItemFocus(id, event)
        })}
        {...(isWeb && {
          onKeyDown: composeEventHandlers(
            (props as React.ComponentProps<'span'>).onKeyDown,
            (event) => {
              if (event.key === 'Tab' && event.shiftKey) {
                context.onItemShiftTab()
                return
              }

              if (event.target !== event.currentTarget) return

              const focusIntent = getFocusIntent(event, context.orientation, context.dir)

              if (focusIntent !== undefined) {
                event.preventDefault()
                const candidates = getItems().filter((item) => item.focusable)
                const origin = pendingMove.current ?? event.currentTarget

                if (focusIntent === 'last' || focusIntent === 'prev') candidates.reverse()
                if (focusIntent === 'prev' || focusIntent === 'next') {
                  const next =
                    candidates.findIndex((item) => item.ref.current === origin) + 1
                  const before = candidates.splice(0, next)
                  if (context.loop) candidates.push(...before)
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
                const destination = candidates[0]?.ref.current
                if (!destination) return
                pendingMove.current = destination
                setTimeout(() => {
                  if (pendingMove.current === destination) pendingMove.current = null
                  // drop a move that is stale: when the timer runs late, the user
                  // may already have tabbed away, and focus must not jump back
                  if (origin.ownerDocument.activeElement !== origin) return
                  context.pendingFocusDetails.current = details
                  focusFirst(candidates)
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

function focusFirst(
  candidates: ({ ref: React.RefObject<HTMLElement | null> } | undefined)[]
) {
  const PREVIOUSLY_FOCUSED_ELEMENT = document.activeElement
  for (const item of candidates) {
    const candidate = item?.ref.current
    if (!candidate) continue
    // if focus is already where we want to go, we don't want to keep going through the candidates
    if (candidate === PREVIOUSLY_FOCUSED_ELEMENT) return
    candidate.focus(keyboardFocus)
    if (document.activeElement !== PREVIOUSLY_FOCUSED_ELEMENT) return
  }
}

export { RovingFocusGroup, RovingFocusGroupItem }

export type { RovingFocusGroupProps, RovingFocusItemProps }
