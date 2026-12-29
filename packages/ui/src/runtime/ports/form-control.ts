import type { ComponentRef } from 'react'

export let canValidateInput: (input: unknown) => input is {
  disabled?: boolean
  willValidate?: boolean
  validity: ComponentRef<'input'>['validity']
  validationMessage: string
  setCustomValidity: (message: string) => void
}

export let isEligibleInput: (
  input: unknown,
  formElement: ComponentRef<'form'> | null
) => boolean

export let observeReset: (owner: ComponentRef<'form'>, reset: () => void) => () => void

export let isDisabledInput: (
  input: ComponentRef<'input'> | undefined
) => boolean | undefined

export let shouldValidateInput: (input: { willValidate?: boolean }) => boolean

export let inputError: (input: { validationMessage: string }) => string

export let hasMissingValue: (input: {
  validity: ComponentRef<'input'>['validity']
}) => boolean

export let readValidity: (
  input: { validity: ComponentRef<'input'>['validity'] },
  state: { -readonly [K in keyof ComponentRef<'input'>['validity']]: boolean | null }
) => Readonly<ComponentRef<'input'>['validity']>

export let clearInputError: (
  input: ComponentRef<'input'>,
  message: string,
  formElement: ComponentRef<'form'> | null
) => void

export let setInputError: (input: unknown, message: string) => boolean

export let restoredText: (
  input: ComponentRef<'input'> | ComponentRef<'textarea'> | null | undefined
) => string | undefined

export function bindFormControl(host: {
  canValidateInput: typeof canValidateInput
  isEligibleInput: typeof isEligibleInput
  observeReset: typeof observeReset
  isDisabledInput: typeof isDisabledInput
  shouldValidateInput: typeof shouldValidateInput
  inputError: typeof inputError
  hasMissingValue: typeof hasMissingValue
  readValidity: typeof readValidity
  clearInputError: typeof clearInputError
  setInputError: typeof setInputError
  restoredText: typeof restoredText
}) {
  ;({
    canValidateInput,
    isEligibleInput,
    observeReset,
    isDisabledInput,
    shouldValidateInput,
    inputError,
    hasMissingValue,
    readValidity,
    clearInputError,
    setInputError,
    restoredText,
  } = host)
}
