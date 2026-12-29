import type { ComponentRef } from 'react'

export function canValidateInput(input: unknown): input is {
  disabled?: boolean
  willValidate?: boolean
  validity: ComponentRef<'input'>['validity']
  validationMessage: string
  setCustomValidity: (message: string) => void
}
export function isEligibleInput(
  input: unknown,
  formElement: ComponentRef<'form'> | null
): boolean
export function observeReset(owner: ComponentRef<'form'>, reset: () => void): () => void
export function isDisabledInput(
  input: ComponentRef<'input'> | undefined
): boolean | undefined
export function shouldValidateInput(input: { willValidate?: boolean }): boolean
export function inputError(input: { validationMessage: string }): string
export function hasMissingValue(input: {
  validity: ComponentRef<'input'>['validity']
}): boolean
export function readValidity(
  input: { validity: ComponentRef<'input'>['validity'] },
  state: { -readonly [K in keyof ComponentRef<'input'>['validity']]: boolean | null }
): Readonly<ComponentRef<'input'>['validity']>
export function clearInputError(
  input: ComponentRef<'input'>,
  message: string,
  formElement: ComponentRef<'form'> | null
): void
export function setInputError(input: unknown, message: string): boolean
export function restoredText(
  input: ComponentRef<'input'> | ComponentRef<'textarea'> | null | undefined
): string | undefined
