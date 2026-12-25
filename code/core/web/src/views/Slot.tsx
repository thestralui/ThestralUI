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
    const { children, ...slotProps } = props

    if (isValidElement(children)) {
      const mergedProps = mergeSlotProps(children, slotProps)
      if (!(children.type as { avoidForwardRef?: boolean }).avoidForwardRef) {
        mergedProps.ref = composeRefs(forwardedRef, (children as any).props.ref)
      }
      return cloneElement(children, mergedProps)
    }

    return Children.count(children) > 1 ? Children.only(null) : null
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
  const merged = mergeSlotStyleProps(slotProps, child.props)
  if (html) mapPressProps(merged)
  return merged
}
