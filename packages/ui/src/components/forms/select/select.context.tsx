import { createStyledContext } from '../../../styling/createStyledContext'
import { usesTeleport } from './uses-teleport'
import { createContext, type ComponentType, type ReactNode } from 'react'
import type { SelectContextValue, SelectItemParentContextValue } from './select.types'

// zIndex flows from root Select prop to SelectContent portal
export const SelectZIndexContext = createContext<number | undefined>(undefined)

// the behavior surface renders a raw native select. the styled thestralui surface
// supplies its native-select skin through this slot.
export const SelectNativeComponentContext = createContext<ComponentType<any> | null>(null)

export const { Provider: SelectProvider, useStyledContext: useSelectContext } =
  createStyledContext<SelectContextValue>(null as any, 'Select')

// these values shouldn't change as often for performance to avoid re-rendering every item

export const {
  Provider: SelectItemParentProvider,
  useStyledContext: useSelectItemParentContext,
} = createStyledContext<SelectItemParentContextValue>(null as any, 'SelectItem')

export const ForwardSelectContext = ({
  context,
  itemContext,
  children,
}: {
  children?: ReactNode
  context: SelectContextValue
  itemContext: SelectItemParentContextValue
}): ReactNode => {
  // when teleport is enabled, context is automatically preserved
  // so we can skip the forwarding logic for better performance
  if (usesTeleport()) {
    return children
  }

  // fall back to context forwarding for legacy portal implementations
  return (
    <SelectProvider scope={context.scopeName} {...context}>
      <SelectItemParentProvider scope={context.scopeName} {...itemContext}>
        {children}
      </SelectItemParentProvider>
    </SelectProvider>
  )
}
