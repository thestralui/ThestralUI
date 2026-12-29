type SheetKeyboardHost = {
  Platform: { OS: string }
  Keyboard: {
    dismiss(): void
    metrics(): { height: number } | null | undefined
    addListener(
      event:
        | 'keyboardWillShow'
        | 'keyboardWillHide'
        | 'keyboardDidShow'
        | 'keyboardDidHide',
      notify: (event: { endCoordinates: { height: number } }) => void
    ): { remove(): void }
  }
}

export function createSheetKeyboard(native: SheetKeyboardHost) {
  function observeKeyboard(
    enabled: boolean,
    show: (height: number) => void,
    hide: () => void
  ) {
    const height = enabled ? native.Keyboard.metrics()?.height : 0
    if (height) show(height)
    else hide()
    if (!enabled) return

    const showEvent =
      native.Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent =
      native.Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const showListener = native.Keyboard.addListener(showEvent, (event) =>
      show(event.endCoordinates.height)
    )
    const hideListener = native.Keyboard.addListener(hideEvent, hide)
    return () => {
      showListener.remove()
      hideListener.remove()
    }
  }

  return {
    observeKeyboard,
    dismiss(afterDismiss?: () => void) {
      native.Keyboard.dismiss()
      afterDismiss?.()
    },
  }
}
