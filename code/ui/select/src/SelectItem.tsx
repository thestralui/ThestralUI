import { useComposedRefs } from '@thestralui/compose-refs'
import { useAdaptIsActive } from '@thestralui/adapt'
import { isAndroid, useIsomorphicLayoutEffect } from '@thestralui/constants'
import {
  createChangeEventDetails,
  createStyledHOC,
  createStyledContext,
  styled,
  View,
} from '@thestralui/core'
import type { GetProps, ThestralUIElement } from '@thestralui/core'
import { composeEventHandlers } from '@thestralui/helpers'
import * as React from 'react'
import { useSelectItemParentContext } from './context'
import { isWeb } from './constants'
import {
  activeChangeDetails,
  getSelectOptionProps,
  getWebOptionProps,
} from './selectionController'
import type { SelectScopedProps, SelectValueChangeDetails } from './types'

/* -------------------------------------------------------------------------------------------------
 * SelectItem
 * -----------------------------------------------------------------------------------------------*/

const ITEM_NAME = 'SelectItem'
type SelectItemContextValue = {
  value: string
  textId: string
  textValue?: string
  isSelected: boolean
}

export const {
  Provider: SelectItemContextProvider,
  useStyledContext: useSelectItemContext,
} = createStyledContext<SelectItemContextValue>(null as any, ITEM_NAME)

export interface SelectItemExtraProps {
  value: string
  disabled?: boolean
  textValue?: string
}

export interface SelectItemProps
  extends
    Omit<GetProps<typeof SelectItemFrame>, keyof SelectItemExtraProps>,
    SelectItemExtraProps {}

export const SelectItemFrame = styled(View, {
  displayName: ITEM_NAME,
  alignItems: 'center',
  flexDirection: 'row',
})

export const SelectItem = createStyledHOC(
  SelectItemFrame,
  function SelectItem(propsIn: SelectScopedProps<SelectItemExtraProps>, forwardedRef) {
    const props: SelectScopedProps<SelectItemProps> = propsIn
    const {
      scope,
      value,
      disabled: disabledProp,
      'aria-disabled': ariaDisabled,
      textValue: textValueProp,
      ...restProps
    } = props
    const disabled = disabledProp ?? ariaDisabled === true

    // items read only the item parent context: the select context carries
    // viewport state (position, scroll arrows) that must not re-render the list
    const context = useSelectItemParentContext(scope)
    const isAdapted = useAdaptIsActive(context.adaptScope)

    const {
      registry,
      mode,
      selectedValues,
      selectValue,
      activeIndexSubscribe,
      activeIndexRef,
      allowMouseUpRef,
      allowSelectRef,
      selectTimeoutRef,
      getItemProps,
      shouldRenderWebNative,
      setActiveIndex,
      lastPointerRef,
      moveActive,
      search,
    } = context

    const isSelected = selectedValues.includes(value)
    const pendingMouseUpSelectionRef = React.useRef(false)
    const itemNodeRef = React.useRef<ThestralUIElement | null>(null)
    const registrationRef = React.useRef<ReturnType<typeof registry.registerItem> | null>(
      null
    )
    const initialRegistration = React.useRef({
      value,
      disabled,
      textValue: textValueProp,
    })

    // the item never subscribes to the registry: its index is read at event
    // time, and the owner mirrors the registry's nodes into the list ref
    useIsomorphicLayoutEffect(() => {
      const registration = registry.registerItem(initialRegistration.current)
      registrationRef.current = registration
      registration.setNode(itemNodeRef.current)
      return () => {
        registrationRef.current = null
        registration.unregister()
      }
    }, [registry])

    useIsomorphicLayoutEffect(() => {
      registrationRef.current?.update({ value, disabled, textValue: textValueProp })
    }, [disabled, textValueProp, value])

    useIsomorphicLayoutEffect(() => {
      registrationRef.current?.setNode(itemNodeRef.current)
    })

    // the only per-item state: this item is the active one. the active index
    // itself is a ref plus an emitter, so a hover re-renders two items, not the list
    const [isActive, setIsActive] = React.useState(false)
    // every item hears every change; only the two whose state flips may set
    // it, since a same-value set still renders once when updates are queued
    const isActiveRef = React.useRef(false)

    React.useEffect(() => {
      const handleActiveIndex = (i: number | null) => {
        const next = i != null && registry.getIndex(value) === i
        if (next !== isActiveRef.current) {
          isActiveRef.current = next
          setIsActive(next)
        }
        if (next && isWeb) {
          // use rAF to focus after browser's click handling completes
          // this prevents the trigger from stealing focus after we set it
          requestAnimationFrame(() => {
            // Another key can activate the next item before this frame. Focusing
            // the old item would activate it again through its focus handler.
            if (isActiveRef.current) itemNodeRef.current?.focus?.()
          })
        }
      }

      // the parent effect may have set it before we subscribed
      handleActiveIndex(activeIndexRef?.current ?? null)

      return activeIndexSubscribe(handleActiveIndex)
    }, [activeIndexRef, activeIndexSubscribe, registry, value])

    const textId = React.useId()

    const refCallback = React.useCallback((node: ThestralUIElement | null) => {
      itemNodeRef.current = node
      registrationRef.current?.setNode(node)
    }, [])

    const composedRefs = useComposedRefs(forwardedRef, refCallback)

    const handleSelect = React.useCallback(
      (event?: any, reason: 'item-press' | 'keyboard' = 'item-press') => {
        if (disabled) return
        const nativeEvent = event?.nativeEvent || event
        selectValue(
          value,
          createChangeEventDetails(
            reason,
            nativeEvent,
            event?.currentTarget
          ) as SelectValueChangeDetails
        )
      },
      [disabled, selectValue, value]
    )

    const handleMouseMove = React.useCallback(
      (event: any) => {
        if (disabled) return
        const index = registry.getIndex(value)
        if (index < 0) return
        const last = lastPointerRef.current
        if (event.clientX === last.x && event.clientY === last.y) return
        last.x = event.clientX
        last.y = event.clientY
        setActiveIndex(
          index,
          activeChangeDetails(
            'item-hover',
            index,
            event.nativeEvent || event,
            event.currentTarget
          )
        )
        // focus within the same event so the active flip and the focus styles land
        // in one commit. the emitter's rAF focus only lands in that commit where
        // the engine aligns mousemove with the frame (Chromium, Firefox); WebKit
        // committed twice per hover.
        if (isWeb) itemNodeRef.current?.focus?.()
      },
      [disabled, lastPointerRef, registry, setActiveIndex, value]
    )

    const handleKeyDown = React.useCallback(
      (event: any) => {
        if (disabled) return
        const key = event.key ?? event.nativeEvent?.key
        if (!getItemProps && (key === 'Home' || key === 'End')) {
          event.preventDefault()
          event.stopPropagation()
          const index = registry.nextEnabledIndex(null, key === 'Home' ? 1 : -1)
          if (index >= 0) {
            setActiveIndex(
              index,
              activeChangeDetails('keyboard', index, event.nativeEvent || event)
            )
          }
          return
        }
        if (key === 'Enter' || key === ' ') {
          event.preventDefault()
          handleSelect(event, 'keyboard')
          return
        }
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          event.preventDefault()
          event.stopPropagation()
          moveActive(key === 'ArrowDown' ? 1 : -1, event.nativeEvent || event)
          return
        }
        if (!getItemProps && key?.length === 1 && !event.metaKey && !event.ctrlKey) {
          search(key, event.nativeEvent || event)
        }
        if (allowSelectRef) {
          allowSelectRef.current = true
        }
      },
      [
        allowSelectRef,
        disabled,
        handleSelect,
        getItemProps,
        moveActive,
        registry,
        search,
        setActiveIndex,
      ]
    )

    function getSelectItemProps() {
      const compose = (name: keyof typeof restProps, handler: (event: any) => void) =>
        composeEventHandlers(restProps[name] as any, handler)
      if (getItemProps) {
        const { onClick, onPress, ...itemProps } = restProps
        const clearPendingSelection = () => {
          pendingMouseUpSelectionRef.current = false
          clearTimeout(selectTimeoutRef!.current)
          allowSelectRef!.current = true
        }
        const interactionProps = getItemProps({
          ...itemProps,
          onTouchMove() {
            allowSelectRef!.current = true
            allowMouseUpRef!.current = false
          },
          onTouchEnd() {
            allowSelectRef!.current = false
            allowMouseUpRef!.current = true
          },
          onMouseMove: handleMouseMove,
          onKeyDown: handleKeyDown,
          onClick(event: React.MouseEvent<HTMLElement>) {
            if (disabled) return
            const shouldSelect =
              pendingMouseUpSelectionRef.current || allowSelectRef!.current
            clearPendingSelection()
            if (shouldSelect) {
              handleSelect(event)
            }
          },
          onMouseUp(event: React.MouseEvent<HTMLElement>) {
            if (disabled) return
            if (!allowMouseUpRef!.current) {
              // Re-enable mouseup and selection for subsequent interactions
              allowMouseUpRef!.current = true
              allowSelectRef!.current = true
              return
            }

            pendingMouseUpSelectionRef.current = allowSelectRef!.current

            // A normal click follows mouseup synchronously. Defer the drag-release
            // fallback so the caller's onClick runs before selection closes the item.
            clearTimeout(selectTimeoutRef!.current)
            selectTimeoutRef!.current = setTimeout(() => {
              allowSelectRef!.current = true
              if (pendingMouseUpSelectionRef.current) {
                pendingMouseUpSelectionRef.current = false
                handleSelect(event)
              }
            })
          },
        } as any)

        const handlers = {
          ...interactionProps,
          onPress,
          onClick(event: any) {
            onClick?.(event)
            if (event.defaultPrevented) clearPendingSelection()
            else interactionProps.onClick?.(event)
          },
        }
        for (const name of [
          'onTouchMove',
          'onTouchEnd',
          'onKeyDown',
          'onMouseUp',
          'onMouseMove',
        ] as const) {
          handlers[name] = compose(name, interactionProps[name])
        }
        return handlers
      }

      return {
        ...restProps,
        onKeyDown: compose('onKeyDown', handleKeyDown),
        onMouseMove: compose('onMouseMove', handleMouseMove),
        onPress: compose('onPress', handleSelect),
      }
    }

    const accessibilityProps =
      process.env.THESTRALUI_TARGET === 'web' || isWeb
        ? getWebOptionProps(isSelected, disabled)
        : getSelectOptionProps(mode, isSelected, disabled, 'native')

    return (
      <SelectItemContextProvider
        scope={scope}
        value={value}
        textId={textId}
        textValue={textValueProp}
        isSelected={isSelected}
      >
        {shouldRenderWebNative ? (
          <option value={value} disabled={disabled}>
            {props.children}
          </option>
        ) : (
          <SelectItemFrame
            render="div"
            ref={composedRefs}
            aria-labelledby={textId}
            data-state={isSelected ? 'active' : 'inactive'}
            data-disabled={disabled ? '' : undefined}
            tabIndex={
              disabled
                ? undefined
                : isAndroid
                  ? 0
                  : isWeb &&
                      isAdapted &&
                      (isActive || (activeIndexRef?.current == null && isSelected))
                    ? 0
                    : -1
            }
            zIndex={100}
            {...getSelectItemProps()}
            {...accessibilityProps}
          />
        )}
      </SelectItemContextProvider>
    )
  },
  {
    disableTheme: true,
  }
)
