import type { CreateNativeToastsFn } from '../../../../contracts/src/system-ui/toasts'

export const createNativeToast: CreateNativeToastsFn = (
  title,
  { message, notificationOptions }
) => {
  if (!('Notification' in window)) {
    return false
  }

  if (Notification.permission !== 'granted') return false

  try {
    const notification = new Notification(title, {
      body: message,
      ...notificationOptions,
    })
    return { nativeToastRef: notification }
  } catch {
    // Permission can be granted in a browser that only supports notifications
    // from service workers. Keep the message available in the app in that case.
    return false
  }
}

/**
 * Request notification permission from the browser.
 * Must be called from a user gesture (click/tap handler).
 */
export async function requestNotificationPermission(): Promise<NotificationPermission | null> {
  if (!('Notification' in window)) return null
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  return Notification.requestPermission()
}
