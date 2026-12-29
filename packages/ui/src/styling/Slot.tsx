'use client'

import { defineComponent } from './defineComponent'
import { createRefComponent } from '../runtime/refs'
// via radix

import { useComposedRefs } from '../runtime/refs'
import { getWebEvents } from '../runtime/ports/eventHandling'
import type { ThestralUIComponentStateRef } from './types/types'
import { Theme } from './theme/Theme'
import { hooks } from './hosts'
import { isWeb } from '../runtime/environment'
import type { ReactNode } from 'react'
import {
  Children,
  Fragment,
  cloneElement,
  createElement,
  isValidElement,
  memo,
  useRef,
  useEffect,
} from 'react'
import type { ViewNonStyleProps } from './View'
import { mergeSlotStyleProps } from './mergeSlotStyleProps'

/* -------------------------------------------------------------------------------------------------
 * Slot
 * -----------------------------------------------------------------------------------------------*/

interface SlotProps extends ViewNonStyleProps {
  children: ReactNode
}

export const Slot = memo(
  createRefComponent<any, SlotProps>(function SlotImpl(props, forwardedRef) {
    const { children: supplied, ...slotProps } = props
    const children = resolveSlotChild(supplied)
    const state = useRef<Pick<ThestralUIComponentStateRef, 'webPress'>>({})
    useEffect(() => {
      const instance = state.current
      return () => clearTimeout(instance.webPress?.timer)
    }, [])
    const childRef = isValidElement<{ ref?: React.Ref<unknown> }>(children)
      ? children.props.ref
      : undefined
    const ref = useComposedRefs(
      forwardedRef,
      childRef === forwardedRef ? undefined : childRef
    )
    if (
      isValidElement<{ children?: ReactNode }>(children) &&
      (children.type === Fragment || children.type === Theme)
    ) {
      return cloneElement(
        children,
        undefined,
        <Slot {...slotProps} ref={forwardedRef}>
          {children.props.children}
        </Slot>
      )
    }
    if (isValidElement(children)) {
      const mergedProps = mergeSlotProps(children, slotProps, state.current)
      if (!(children.type as { avoidForwardRef?: boolean }).avoidForwardRef) {
        mergedProps.ref = ref
      }
      return cloneElement(children, mergedProps)
    }

    return null
  })
)

/* -------------------------------------------------------------------------------------------------
 * Slottable
 * -----------------------------------------------------------------------------------------------*/

export const Slottable = defineComponent(
  ({ children }: { children: ReactNode }) => {
    return <>{children}</>
  },
  { displayName: 'Slottable' }
)

/* ---------------------------------------------------------------------------------------------- */

const pressMap: Record<string, string> = isWeb
  ? {
      onPress: 'onClick',
      onPressOut: 'onMouseUp',
      onPressIn: 'onMouseDown',
    }
  : {}

function mapPressProps(props: Record<string, any>) {
  for (const key in pressMap) {
    if (props[key] != null) {
      props[pressMap[key]] = props[key]
      delete props[key]
    }
  }
}

function mergeSlotProps(
  child: any,
  slotProps: Record<string, any>,
  instance: Pick<ThestralUIComponentStateRef, 'webPress'>
) {
  const html = typeof child.type === 'string'
  if (
    html &&
    isWeb &&
    (slotProps.onLongPress || slotProps.onPressIn || slotProps.onPressOut)
  ) {
    const original = { ...slotProps }
    const handlers = getWebEvents(
      {
        ...original,
        onPress: original.onPress ?? original.onClick,
      },
      instance,
      original
    )
    for (const key of [
      'onPress',
      'onPressIn',
      'onPressOut',
      'onLongPress',
      'delayLongPress',
    ])
      delete slotProps[key]
    Object.assign(slotProps, handlers)
  } else if (html) mapPressProps(slotProps)
  const disabled = slotProps.disabled === true
  const merged = mergeSlotStyleProps(slotProps, child.props)
  // The slotted element is the owner's host. A child default must not
  // reactivate it or replace the disabled state exposed to a screen reader.
  if (disabled) {
    merged.disabled = true
    merged.onPress = merged.onPressIn = merged.onPressOut = undefined
    if ('onLongPress' in merged) merged.onLongPress = undefined
    merged.onClick = undefined
    if (isWeb) {
      merged['aria-disabled'] = true
      // cloneElement only clears an authored property if we replace it.
      if (child.type === 'a') merged.href = undefined
    } else {
      merged.accessibilityState = { ...merged.accessibilityState, disabled: true }
      merged.onAccessibilityTap = undefined
    }
  }
  if (html) mapPressProps(merged)
  return merged
}

function resolveSlotChild(supplied: ReactNode) {
  let children = supplied
  if (!isValidElement(supplied) || supplied.type === Slottable) {
    const parts = Children.toArray(supplied)
    const markers = parts.filter(
      (part) => isValidElement(part) && part.type === Slottable
    )
    if (markers.length === 1) {
      const marker = markers[0]
      const target =
        isValidElement<{ children: ReactNode }>(marker) && marker.props.children
      if (!isValidElement<{ children?: ReactNode }>(target)) return Children.only(target)
      children = cloneElement(
        target,
        undefined,
        ...parts.map((part) => (part === marker ? target.props.children : part))
      )
    } else {
      children = parts.length > 1 ? Children.only(null) : parts[0]
    }
  }

  if (typeof children === 'number' || typeof children === 'string') {
    children = createElement(isWeb ? 'span' : hooks.getBaseViews?.().Text, null, children)
  }
  return children
}
