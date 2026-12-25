import { createRefComponent } from '@thestralui/compose-refs'
// via radix

import { composeRefs } from '@thestralui/compose-refs'
import { isWeb } from '@thestralui/constants'
import type { ReactNode } from 'react'
import { Children, cloneElement, isValidElement, memo } from 'react'
import type { ViewNonStyleProps } from './View'
import { mergeSlotStyleProps } from '../helpers/mergeSlotStyleProps'

/* -------------------------------------------------------------------------------------------------
 * Slot
 * -----------------------------------------------------------------------------------------------*/

interface SlotProps extends ViewNonStyleProps {
  children: ReactNode
}

export const Slot = memo(
  createRefComponent<any, SlotProps>(function Slot(props, forwardedRef) {
    const { children: supplied, ...slotProps } = props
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
        if (!isValidElement<{ children?: ReactNode }>(target))
          return Children.only(target)
        children = cloneElement(
          target,
          undefined,
          ...parts.map((part) => (part === marker ? target.props.children : part))
        )
      } else {
        children = parts.length > 1 ? Children.only(null) : parts[0]
      }
    }

    if (isValidElement(children)) {
      const mergedProps = mergeSlotProps(children, slotProps)
      if (!(children.type as { avoidForwardRef?: boolean }).avoidForwardRef) {
        mergedProps.ref = composeRefs(forwardedRef, (children as any).props.ref)
      }
      return cloneElement(children, mergedProps)
    }

    return null
  })
)

/* -------------------------------------------------------------------------------------------------
 * Slottable
 * -----------------------------------------------------------------------------------------------*/

export const Slottable = ({ children }: { children: ReactNode }) => {
  return <>{children}</>
}

Slottable['displayName'] = 'Slottable'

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
    if (key in props) {
      props[pressMap[key]] = props[key]
      delete props[key]
    }
  }
}

function mergeSlotProps(child: any, slotProps: Record<string, any>) {
  const html = typeof child.type === 'string'
  if (html) mapPressProps(slotProps)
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
    } else {
      merged.accessibilityState = { ...merged.accessibilityState, disabled: true }
      merged.onAccessibilityTap = undefined
    }
  }
  if (html) mapPressProps(merged)
  return merged
}
