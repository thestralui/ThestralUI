import {
  observeSelectPosition,
  revealSelectOption,
  arrowHeight,
  clearSelectHeight,
  sizeSelectList,
  selectOverflow,
} from '../../../runtime/ports/select-layout'
import {
  isEditableComboBox,
  hasSelectFocus,
  focusSelectOption,
  observeSelectPointer,
} from '../../../runtime/ports/select-events'
import {
  selectField,
  restoreSelection,
  selectedLabel,
  observeSelectedText,
} from '../../../runtime/ports/select-field'
import {
  inner,
  offset,
  shift,
  useFloatingRaw as useFloatingDom,
  useTypeahead,
  type Middleware,
  type SideObject,
} from '../../../runtime/overlay/positioning'
import { listenForReset } from '../../../runtime/ports/choice'
import { useComposedRefs } from '../../../runtime/refs'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { type ThestralUIElement } from '../../../styling/types/types'
import { Text } from '../../../styling/types/native-view'
import { useEvent } from '../../../runtime/event'
import { useIsTouchDevice } from '../../../styling/useIsTouchDevice'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import * as React from 'react'
import { SCROLL_ARROW_THRESHOLD } from './select.constants'
import { activeChangeDetails } from './selection-controller'
import {
  SelectItemParentProvider,
  SelectProvider,
  useSelectContext,
  useSelectItemParentContext,
} from './select.context'
import type { SelectImplProps, SelectOpenChangeDetails } from './select.types'

const allHandlers = { checkDefaultPrevented: false }

const matchTriggerWidth: Middleware = {
  name: 'matchTriggerWidth',
  async fn({ rects, elements, platform }) {
    sizeSelectList(elements.floating, rects.reference.width)
    const next = await platform.getDimensions(elements.floating)
    return next.width !== rects.floating.width || next.height !== rects.floating.height
      ? { reset: { rects: true } }
      : {}
  },
}

export const SelectInlineImpl = (
  props: Pick<SelectImplProps, 'scope' | 'open' | 'listContentRef' | 'children'>
) => {
  const { scope, children, open = false, listContentRef } = props

  const selectContext = useSelectContext(scope)
  const selectItemParentContext = useSelectItemParentContext(scope)
  const { setActiveIndex, selectedIndex, activeIndexRef, mode } = selectContext

  const { requestOpenChange, registry, lastPointerRef, activeIndexSubscribe } =
    selectItemParentContext

  const touch = useIsTouchDevice()

  const { listRef: listItemsRef } = selectItemParentContext
  const overflowRef = React.useRef<null | SideObject>(null)
  const upArrowRef = React.useRef<HTMLDivElement | null>(null)
  const downArrowRef = React.useRef<HTMLDivElement | null>(null)
  const allowSelectRef = React.useRef(false)
  const openingPoint = React.useRef<{ x: number; y: number } | null>(null)
  const allowMouseUpRef = React.useRef(true)
  const selectTimeoutRef = React.useRef<any>(null)
  const latestKeyboardEventRef = React.useRef<Event | undefined>(undefined)
  const isMouseOutside = React.useRef(false)

  const [controlledScrolling, setControlledScrolling] = React.useState(false)
  const [fallback, setFallback] = React.useState(false)

  // close when mouseup outside select
  useIsomorphicLayoutEffect(() => {
    if (process.env.THESTRALUI_TARGET !== 'web' || !open) return
    const trackOpening = (e: MouseEvent) => {
      const p = openingPoint.current
      if (!p) return
      // The selected option can open beneath the stationary pointer. Consume
      // only that opening release, including after the 300 ms drag timer.
      if (p.x === e.clientX && p.y === e.clientY) {
        if (e.type === 'mousemove') return
        if (e.type === 'mouseup' && e.button === 0) allowMouseUpRef.current = false
      }
      openingPoint.current = null
    }
    const mouseUp = (e: MouseEvent) => {
      if (isMouseOutside.current) {
        requestOpenChange(
          false,
          createChangeEventDetails('outside-press', e) as SelectOpenChangeDetails
        )
      }
    }
    const stop = observeSelectPointer(trackOpening, mouseUp)
    return () => {
      openingPoint.current = null
      stop()
    }
  }, [open, requestOpenChange])

  // Read arrow geometry during positioning, after the list has mounted.
  const positionSelected = useEvent((state: Parameters<Middleware['fn']>[0]) => {
    return inner({
      listRef: listItemsRef!,
      overflowRef,
      index: selectedIndex,
      onFallbackChange: setFallback,
      padding:
        10 + Math.max(arrowHeight(upArrowRef.current), arrowHeight(downArrowRef.current)),
      minItemsVisible: touch ? 10 : 4,
      referenceOverflowThreshold: 20,
    }).fn(state)
  })
  const alignSelected: Middleware = {
    name: 'inner',
    options: { index: selectedIndex, touch },
    fn: positionSelected,
  }
  const {
    x,
    y,
    strategy,
    refs,
    update,
    placement: computedPlacement,
  } = useFloatingDom({
    open,
    placement: 'bottom-start',
    // The removed alternate stack was the logic from floating-ui,
    // but it causes issues (open, drag select, close, then re-open its not positioned "over")
    // https://github.com/floating-ui/floating-ui/blob/master/packages/react/test/visual/components/MacSelect.tsx
    middleware: [matchTriggerWidth, alignSelected, offset({ crossAxis: -4 }), shift()],
  } as any)

  // the arrows are booleans that flip at a threshold, never the scroll offset
  // itself, so a scroll event costs no render unless an arrow appears or goes
  const [canScrollUp, setCanScrollUp] = React.useState(false)
  const [canScrollDown, setCanScrollDown] = React.useState(false)
  const { floating: floatingRef } = refs
  const updateScrollArrows = React.useCallback(() => {
    const el = floatingRef.current
    if (!el) return
    const { above, below } = selectOverflow(el)
    setCanScrollUp(above > SCROLL_ARROW_THRESHOLD)
    setCanScrollDown(below > SCROLL_ARROW_THRESHOLD)
  }, [floatingRef])

  // Page scrolling moves both absolute coordinates together. An inner
  // scroller moves just the reference. Preserve the user's own list scroll.
  useIsomorphicLayoutEffect(() => {
    if (!open) return
    return observeSelectPosition(refs.reference.current, update)
  }, [update, open, refs])

  const navigate = useEvent(
    (index: number | null, reason: 'keyboard' | 'list-navigation') => {
      if (index !== null) {
        setActiveIndex(
          index,
          activeChangeDetails(reason, index, latestKeyboardEventRef.current)
        )
      }
    }
  )

  // the interaction context for the floating hooks. every hook memoizes its
  // props on this object, and those props sit in the item context, so a new
  // identity here re-renders every item
  const dataRef = React.useRef<{
    openEvent?: Event
    placement?: string
    typing?: boolean
  }>({})
  React.useInsertionEffect(() => {
    dataRef.current.placement = computedPlacement
  }, [computedPlacement])
  const onOpenChange = useEvent(
    (nextOpen: boolean, event?: Event | React.MouseEvent, reason?: string) => {
      requestOpenChange(
        nextOpen,
        createChangeEventDetails(
          reason === 'list-navigation' ? 'keyboard' : 'trigger-press',
          event,
          refs.reference.current
        ) as SelectOpenChangeDetails
      )
    }
  )
  const pointerDown = React.useRef(false)

  // Items own their active index and keyboard focus in every presentation. The
  // floating viewport only needs to handle keys which reach it or its trigger.
  const onListKeyDown = useEvent((event: React.KeyboardEvent) => {
    if (event.which === 229) return
    const { key, currentTarget } = event
    const down = key === 'ArrowDown'
    const up = key === 'ArrowUp'
    const onTrigger = currentTarget === refs.reference.current
    if (!down && !up && (onTrigger || (key !== 'Home' && key !== 'End'))) return
    if (!open && !onTrigger) return
    if (!down && !up && isEditableComboBox(refs.reference.current)) return
    event.preventDefault()
    event.stopPropagation()
    if (!open) {
      onOpenChange(true, event.nativeEvent, 'list-navigation')
      return
    }
    const direction = down || key === 'Home' ? 1 : -1
    const atEdge = (!down && !up) || hasSelectFocus(currentTarget)
    const current = onTrigger ? selectedIndex : activeIndexRef.current
    const next = registry.nextEnabledIndex(atEdge ? null : current, direction)
    if (next < 0) return
    if (!atEdge && current != null && (next - current) * direction < 0) return
    navigate(next, 'list-navigation')
  })
  const onItemFocus = useEvent((event: React.FocusEvent<React.ComponentRef<'span'>>) => {
    if (!open) return
    const index = listItemsRef!.current.indexOf(event.currentTarget)
    if (index >= 0) navigate(index, 'list-navigation')
  })
  const typeahead = useTypeahead(
    { open, dataRef },
    {
      listRef: listContentRef,
      onMatch: (index) => {
        if (open) navigate(index, 'keyboard')
      },
      selectedIndex,
      activeIndex: null,
    }
  )
  const getItemProps = React.useCallback(
    (props: React.HTMLProps<React.ComponentRef<'span'>> = {}) => ({
      ...props,
      onKeyDown(event: React.KeyboardEvent<React.ComponentRef<'span'>>) {
        // Multiple selection uses Space to toggle the focused member after
        // a search. In single selection it continues a multiword query.
        if (mode === 'single' && event.key === ' ' && dataRef.current.typing) {
          event.preventDefault()
          return
        }
        props.onKeyDown?.(event)
      },
      onFocus: composeEventHandlers(props.onFocus, onItemFocus, allHandlers),
      onClick: composeEventHandlers(
        props.onClick,
        (event) => {
          focusSelectOption(event.currentTarget)
        },
        allHandlers
      ),
    }),
    [mode, onItemFocus]
  )

  const interactionsContext = React.useMemo(
    () => ({
      getReferenceProps(
        props: React.HTMLProps<
          NonNullable<React.ComponentRef<'span'>['parentElement']>
        > = {}
      ) {
        const toggle = (event: React.MouseEvent) =>
          onOpenChange(!open, event.nativeEvent, 'click')
        return {
          ...props,
          onPointerDown: composeEventHandlers(
            props.onPointerDown,
            (event) => {
              pointerDown.current = !!event.pointerType
            },
            allHandlers
          ),
          onMouseDown: composeEventHandlers(
            props.onMouseDown,
            (event) => {
              // A scroll can replay a stationary mouse move. Keep its position so
              // it cannot move focus away from the option chosen with the keyboard.
              if (!event.defaultPrevented) {
                lastPointerRef.current.x = event.clientX
                lastPointerRef.current.y = event.clientY
              }
              if (event.button !== 0) return
              if (!open) {
                openingPoint.current = { x: event.clientX, y: event.clientY }
                event.preventDefault()
              }
              toggle(event)
            },
            allHandlers
          ),
          onClick: composeEventHandlers(
            props.onClick,
            (event) => {
              if (!pointerDown.current) toggle(event)
              pointerDown.current = false
            },
            allHandlers
          ),
          onKeyDown: composeEventHandlers(
            props.onKeyDown,
            (event) => {
              if (!event.defaultPrevented) {
                latestKeyboardEventRef.current = event.nativeEvent
                if (
                  event.key === 'Enter' ||
                  event.code === 'Space' ||
                  (event.key === ' ' && !dataRef.current.typing)
                ) {
                  event.preventDefault()
                  onOpenChange(true, event.nativeEvent, 'list-navigation')
                }
              }
              pointerDown.current = false
              onListKeyDown(event)
              typeahead.reference?.onKeyDown?.(event)
            },
            allHandlers
          ),
        }
      },
      getFloatingProps(props?: React.HTMLProps<React.ComponentRef<'span'>>) {
        const onPointerInside = () => {
          isMouseOutside.current = false
          setControlledScrolling(false)
        }
        return {
          'aria-orientation': 'vertical',
          ref: refs.floating,
          ...typeahead.floating,
          ...props,
          onPointerEnter: onPointerInside,
          onPointerLeave() {
            isMouseOutside.current = true
          },
          onPointerMove: onPointerInside,
          onKeyDown(event: React.KeyboardEvent<React.ComponentRef<'span'>>) {
            latestKeyboardEventRef.current = event.nativeEvent
            setControlledScrolling(true)
            onListKeyDown(event)
            typeahead.floating?.onKeyDown?.(event)
          },
          onKeyUp: composeEventHandlers(
            props?.onKeyUp,
            typeahead.floating?.onKeyUp,
            allHandlers
          ),
          onContextMenu(event: React.MouseEvent) {
            event.preventDefault()
          },
          onScroll: updateScrollArrows,
        }
      },
    }),
    [
      open,
      refs,
      typeahead,
      onListKeyDown,
      setControlledScrolling,
      onOpenChange,
      updateScrollArrows,
      lastPointerRef,
    ]
  )

  const floatingPosition = React.useMemo(
    () => ({ position: strategy, top: y ?? '', left: x ?? '' }),
    [strategy, x, y]
  )

  // effects

  useIsomorphicLayoutEffect(() => {
    if (open) {
      allowMouseUpRef.current = false

      selectTimeoutRef.current = setTimeout(() => {
        allowSelectRef.current = true
        allowMouseUpRef.current = true
      }, 300)

      return () => {
        clearTimeout(selectTimeoutRef.current)
      }
    }
    allowSelectRef.current = false
    allowMouseUpRef.current = true
    isMouseOutside.current = false
    setCanScrollUp(false)
    setCanScrollDown(false)
    setFallback(false)
    setControlledScrolling(false)
  }, [open])

  // scroll activeIndex into view during keyboard nav
  React.useEffect(() => {
    if (!open) return

    const scrollActiveIntoView = (index: number | null) => {
      if (controlledScrolling && index != null) {
        revealSelectOption(listItemsRef!.current[index])
      }
      updateScrollArrows()
    }

    scrollActiveIntoView(activeIndexRef.current)

    return activeIndexSubscribe(scrollActiveIntoView)
  }, [
    open,
    controlledScrolling,
    activeIndexRef,
    activeIndexSubscribe,
    listItemsRef,
    updateScrollArrows,
  ])

  React.useEffect(() => {
    if (open && fallback) {
      if (selectedIndex != null) {
        revealSelectOption(listItemsRef!.current[selectedIndex])
      }
    }
  }, [open, fallback, selectedIndex, listItemsRef])

  useIsomorphicLayoutEffect(() => {
    if (refs.floating.current && fallback) {
      clearSelectHeight(refs.floating.current)
    }
  }, [refs, fallback])

  // build a minimal floating context for SelectViewport/SelectScrollButton
  const floatingContext = React.useMemo(
    () => ({
      refs,
      dataRef,
    }),
    [refs]
  )

  return (
    <SelectProvider
      scope={scope}
      {...(selectContext as Required<typeof selectContext>)}
      updateScrollArrows={updateScrollArrows}
      fallback={fallback}
      floatingContext={floatingContext as any}
      interactions={interactionsContext}
      floatingPosition={floatingPosition}
      canScrollDown={open && canScrollDown}
      canScrollUp={open && canScrollUp}
      controlledScrolling={controlledScrolling}
      blockSelection={false}
      upArrowRef={upArrowRef}
      downArrowRef={downArrowRef}
      update={update}
    >
      <SelectItemParentProvider
        scope={scope}
        {...selectItemParentContext}
        allowMouseUpRef={allowMouseUpRef}
        allowSelectRef={allowSelectRef}
        dataRef={dataRef as any}
        getItemProps={getItemProps}
        listRef={listItemsRef}
        selectTimeoutRef={selectTimeoutRef}
      >
        {children}
      </SelectItemParentProvider>
    </SelectProvider>
  )
}

export function useNativeSelectLabel(
  forwardedRef: React.Ref<ThestralUIElement> | undefined,
  controlled: boolean,
  context: ReturnType<typeof useSelectItemParentContext>,
  useSelectionName: boolean
): { ref: React.Ref<ThestralUIElement>; 'aria-label'?: string } {
  const fieldRef = React.useRef<ThestralUIElement>(null)
  const ref = useComposedRefs(forwardedRef, fieldRef)
  const initial = React.useRef(context.selectedValues)
  useIsomorphicLayoutEffect(() => {
    const field = selectField(fieldRef.current)
    if (!field) return
    return listenForReset(field, (event) => {
      const selected = controlled ? context.selectedValues : initial.current
      const multiple = restoreSelection(field, selected)
      if (!controlled) {
        context.changeNativeValue(multiple ? selected : (selected[0] ?? ''), event)
      }
    })
  })
  // A standalone option group has no trigger to supply its name. Preserve
  // its historical text fallback, while Select.Trigger uses only its label
  // and never repeats Select.Value as the accessible name.
  const [selectionLabel, setSelectionLabel] = React.useState<string>()
  useIsomorphicLayoutEffect(() => {
    if (!useSelectionName) return
    const field = selectField(fieldRef.current)
    if (field) setSelectionLabel(selectedLabel(field))
  })
  return { ref, 'aria-label': useSelectionName ? selectionLabel : undefined }
}

export function NativeSelectValue() {
  const ref = React.useRef<React.ComponentRef<typeof Text>>(null)
  useIsomorphicLayoutEffect(() => {
    return observeSelectedText(ref.current)
  }, [])

  return (
    <Text
      aria-hidden
      display="none"
      gridColumn="1"
      gridRow="1"
      contain="inline-size"
      pointerEvents="none"
      whiteSpace="break-spaces"
      overflowWrap="anywhere"
      borderColor="transparent"
      borderStyle="solid"
      ref={ref}
    />
  )
}
