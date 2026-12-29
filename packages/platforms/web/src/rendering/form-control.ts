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
