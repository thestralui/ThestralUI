export function canValidateInput(input: any): input is {
  disabled?: boolean
  willValidate?: boolean
  validity: ValidityState
  validationMessage: string
  setCustomValidity: (message: string) => void
} {
  return Boolean(
    input &&
    input.validity &&
    typeof input.setCustomValidity === 'function' &&
    !input.disabled
  )
}

export function isEligibleInput(input: any, formElement: HTMLFormElement | null) {
  if (input.matches?.(':disabled')) {
    return false
  }
  if (!formElement || input.form === formElement) {
    return true
  }
  return input.form === null && !input.hasAttribute?.('form')
}

export function observeReset(owner: HTMLFormElement, reset: () => void) {
  const restore = (event: Event) =>
    queueMicrotask(() => {
      if (!event.defaultPrevented) reset()
    })
  owner.addEventListener('reset', restore)
  return () => owner.removeEventListener('reset', restore)
}

export function isDisabledInput(input: HTMLInputElement | undefined) {
  return input && (input.disabled || input.matches?.(':disabled'))
}

export function shouldValidateInput(input: { willValidate?: boolean }) {
  return input.willValidate !== false
}

export function inputError(input: { validationMessage: string }) {
  return input.validationMessage
}

export function hasMissingValue(input: { validity: ValidityState }) {
  return input.validity.valueMissing
}

export function readValidity(input: { validity: ValidityState }) {
  const { validity } = input
  return {
    valid: Boolean(validity.valid),
    badInput: Boolean(validity.badInput),
    customError: Boolean(validity.customError),
    patternMismatch: Boolean(validity.patternMismatch),
    rangeOverflow: Boolean(validity.rangeOverflow),
    rangeUnderflow: Boolean(validity.rangeUnderflow),
    stepMismatch: Boolean(validity.stepMismatch),
    tooLong: Boolean(validity.tooLong),
    tooShort: Boolean(validity.tooShort),
    typeMismatch: Boolean(validity.typeMismatch),
    valueMissing: Boolean(validity.valueMissing),
  }
}

export function clearInputError(
  input: HTMLInputElement,
  message: string,
  formElement: HTMLFormElement | null
) {
  if (
    input.validity.customError &&
    input.validationMessage === message &&
    isEligibleInput(input, formElement)
  ) {
    input.setCustomValidity('')
  }
}

export function setInputError(input: unknown, message: string) {
  if (
    !canValidateInput(input) ||
    !shouldValidateInput(input) ||
    input.validity.customError
  )
    return false
  input.setCustomValidity(message)
  return true
}

export function restoredText(
  input: HTMLInputElement | HTMLTextAreaElement | null | undefined
) {
  if (
    input?.localName === 'textarea' ||
    (input?.localName === 'input' && !['checkbox', 'radio', 'file'].includes(input.type))
  )
    return input.value
}
