const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

export function activateRadio(button: HTMLButtonElement | null) {
  button?.click()
}

export function observeRadioKeys(
  button: HTMLButtonElement,
  isArrowKeyPressedRef: { current: boolean }
) {
  const group = button.closest?.('[role="radiogroup"]')
  if (!group) return
  let clearArrow: ReturnType<typeof setTimeout> | undefined
  const trackArrow = (event: Event) => {
    const origin = event.target as React.ComponentRef<'span'>
    if (
      !ARROW_KEYS.includes((event as KeyboardEvent).key) ||
      origin.closest('[role="radiogroup"]') !== group ||
      origin.getAttribute('role') !== 'radio'
    )
      return
    clearTimeout(clearArrow)
    if (event.type === 'keydown') {
      isArrowKeyPressedRef.current = true
    } else {
      // Roving focus can move after the matching keyup.
      clearArrow = setTimeout(() => {
        isArrowKeyPressedRef.current = false
      })
    }
  }
  group.addEventListener('keydown', trackArrow)
  group.addEventListener('keyup', trackArrow)
  return () => {
    clearTimeout(clearArrow)
    group.removeEventListener('keydown', trackArrow)
    group.removeEventListener('keyup', trackArrow)
  }
}
