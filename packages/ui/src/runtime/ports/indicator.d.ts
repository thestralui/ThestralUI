import type { ToastOptions } from '../../../../contracts/src/system-ui/toasts'

type IndicatorOptions = Pick<ToastOptions, 'message' | 'duration'> & {
  burntOptions?: Omit<ToastOptions, 'message' | 'duration' | 'notificationOptions'>
}
export function showIndicator(
  toast: (request: object) => unknown,
  title: string,
  options: IndicatorOptions
): boolean | Promise<void>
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
export function bindIndicator(
  host: IndicatorHost | undefined,
  presentationID: string,
  onDismiss: () => void,
  closeCustom: () => void
): {
  drag:
    | {
        remove(): void
      }
    | undefined
  close(): void
}
