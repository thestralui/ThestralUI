type SheetKeyboardHost = {
  Platform: {
    OS: string
  }
  Keyboard: {
    dismiss(): void
    metrics():
      | {
          height: number
        }
      | null
      | undefined
    addListener(
      event:
        | 'keyboardWillShow'
        | 'keyboardWillHide'
        | 'keyboardDidShow'
        | 'keyboardDidHide',
      notify: (event: {
        endCoordinates: {
          height: number
        }
      }) => void
    ): {
      remove(): void
    }
  }
}

export let createSheetKeyboard: (native: SheetKeyboardHost) => {
  observeKeyboard: (
    enabled: boolean,
    show: (height: number) => void,
    hide: () => void
  ) => (() => void) | undefined
  dismiss(afterDismiss?: () => void): void
}

export function bindSheetKeyboard(host: {
  createSheetKeyboard: typeof createSheetKeyboard
}) {
  ;({ createSheetKeyboard } = host)
}
