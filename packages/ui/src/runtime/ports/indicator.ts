import type { ToastOptions } from '@thestralui/contracts/system-ui/toasts'

type IndicatorOptions = Pick<ToastOptions, 'message' | 'duration'> & {
  burntOptions?: Omit<ToastOptions, 'message' | 'duration' | 'notificationOptions'>
}

export let showIndicator: (
  toast: (request: object) => unknown,
  title: string,
  options: IndicatorOptions
) => boolean | Promise<void>

type IndicatorHost = {
  addListener?(
    event: 'onToastDragDismiss',
    listener: (event: { presentationID: string }) => void
  ): {
    remove(): void
  }
  toastAsync?: unknown
  dismissToastAsync?(id: string): unknown
}

export let bindIndicator: (
  host: IndicatorHost | undefined,
  presentationID: string,
  onDismiss: () => void,
  closeCustom: () => void
) => {
  drag:
    | {
        remove(): void
      }
    | undefined
  close(): void
}

export function bindIndicatorHost(host: {
  showIndicator: typeof showIndicator
  bindIndicator: typeof bindIndicator
}) {
  ;({ showIndicator, bindIndicator } = host)
}
