import type { SelectImplProps } from './types'

export const SelectInlineImpl = (
  props: Pick<SelectImplProps, 'scope' | 'open' | 'listContentRef' | 'children'>
) => {
  return <>{props.children}</>
}

export const NativeSelectValue = () => null

export const useNativeSelectLabel = () => undefined
