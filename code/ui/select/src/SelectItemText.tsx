import { isWeb } from './constants'
import type { GetProps, ThestralUITextElement } from '@thestralui/core'
import {
  createStyledHOC,
  styled,
  Text,
  useIsomorphicLayoutEffect,
} from '@thestralui/core'
import * as React from 'react'

import { useSelectItemParentContext } from './context'
import { useSelectItemContext } from './SelectItem'
import type { SelectScopedProps } from './types'

/* -------------------------------------------------------------------------------------------------
 * SelectItemText
 * -----------------------------------------------------------------------------------------------*/

export const ITEM_TEXT_NAME = 'SelectItemText'

export const SelectItemTextFrame = styled(Text, {
  displayName: ITEM_TEXT_NAME,
  minWidth: 0,
  flexShrink: 1,
  overflowWrap: 'anywhere',
})

type SelectItemTextExtraProps = SelectScopedProps<{}>
export type SelectItemTextProps = GetProps<typeof SelectItemTextFrame> &
  SelectItemTextExtraProps

export const SelectItemText = createStyledHOC(
  SelectItemTextFrame,
  function SelectItemText(
    propsIn: SelectItemTextExtraProps,
    forwardedRef: React.Ref<ThestralUITextElement> | null
  ) {
    const props: SelectItemTextProps = propsIn
    const { scope, ...itemTextProps } = props
    // note: only uses itemParentContext (not selectContext) to avoid re-renders
    // when activeIndex changes on hover
    const itemParentContext = useSelectItemParentContext(scope)
    const itemContext = useSelectItemContext(scope)
    useIsomorphicLayoutEffect(() => {
      return itemParentContext.registry.registerLabel(
        itemContext.value,
        props.children,
        itemContext.textValue
      )
    }, [
      itemContext.textValue,
      itemContext.value,
      itemParentContext.registry,
      props.children,
    ])

    if (itemParentContext.shouldRenderWebNative) {
      return props.children
    }

    return (
      <SelectItemTextFrame
        id={itemContext.textId}
        {...itemTextProps}
        ref={forwardedRef}
      />
    )
  },
  // Web select/optgroup/option elements cannot contain Theme host spans.
  // The drawn frame receives the original theme prop directly.
  { disableTheme: isWeb }
)
