import type { ComponentRef, FunctionComponent, RefObject, SyntheticEvent } from 'react'

export const ChoiceInput: FunctionComponent<{
  type: 'checkbox' | 'radio'
  checked: boolean | 'indeterminate'
  control: ComponentRef<'span'> | null
  activation: RefObject<boolean>
  reset?: () => void
  name?: string
  form?: string
  required?: boolean
  disabled?: boolean
  value?: string
}>
export function listenForReset(
  input: ComponentRef<'input'> | ComponentRef<'select'>,
  reset: (event: SyntheticEvent['nativeEvent']) => void
): (() => void) | undefined
