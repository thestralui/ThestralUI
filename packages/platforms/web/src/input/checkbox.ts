export function asCheckboxInput(host: unknown) {
  const input = host as HTMLInputElement | null
  return input?.tagName === 'INPUT' ? input : null
}

export function observeCheckboxKeys(button: HTMLButtonElement | null) {
  // React Native Web's Pressable handles Enter for every role and Space
  // only for buttons. Supply checkbox behavior on non-native hosts before
  // its delegated press listener runs. DOM inputs and buttons own Space.
  if (
    !button?.addEventListener ||
    button.tagName === 'BUTTON' ||
    button.tagName === 'INPUT'
  )
    return
  let armed = false
  const resetSpace = () => {
    armed = false
  }
  const key = (event: KeyboardEvent) => {
    if (event.target !== button || event.defaultPrevented) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    event.stopPropagation()
    if (event.key !== ' ') return
    if (event.type === 'keydown') {
      if (!event.repeat) armed = true
    } else if (armed) {
      resetSpace()
      button.click()
    }
  }
  button.addEventListener('keydown', key)
  button.addEventListener('keyup', key)
  button.addEventListener('blur', resetSpace)
  return () => {
    button.removeEventListener('keydown', key)
    button.removeEventListener('keyup', key)
    button.removeEventListener('blur', resetSpace)
  }
}
