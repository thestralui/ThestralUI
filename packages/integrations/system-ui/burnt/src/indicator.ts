import type { ToastOptions } from '../../../../contracts/src/system-ui/toasts'

type IndicatorOptions = Pick<ToastOptions, 'message' | 'duration'> & {
  burntOptions?: Omit<ToastOptions, 'message' | 'duration' | 'notificationOptions'>
}

export function showIndicator(
  toast: (request: object) => unknown,
  title: string,
  { message, duration, burntOptions }: IndicatorOptions
): boolean | Promise<void> {
  const result = toast({
    title,
    message,
    duration: duration ? duration / 1000 : undefined,
    ...burntOptions,
  })
  return result instanceof Promise ? result : true
}

type IndicatorHost = {
  addListener?(
    event: 'onToastDragDismiss',
    listener: (event: { presentationID: string }) => void
  ): { remove(): void }
  toastAsync?: unknown
  dismissToastAsync?(id: string): unknown
}

export function bindIndicator(
  host: IndicatorHost | undefined,
  presentationID: string,
  onDismiss: () => void,
  closeCustom: () => void
) {
  const drag = host?.addListener?.('onToastDragDismiss', (event) => {
    if (event.presentationID === presentationID) onDismiss()
  })
  return {
    drag,
    close() {
      // Stock Burnt's dismissAllAlerts closes dialogs, not toast indicators.
      // Use the tagged method where available, or a custom adapter's closer.
      if (host?.dismissToastAsync) void host.dismissToastAsync(presentationID)
      else if (!host?.toastAsync) closeCustom()
    },
  }
}
