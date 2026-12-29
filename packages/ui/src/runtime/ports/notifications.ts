import type { Toasts } from '@thestralui/contracts/system-ui/toasts'

export let createNativeToast: Toasts['createNativeToast']

export let requestNotificationPermission: Toasts['requestNotificationPermission']

export function bindNotifications(host: {
  createNativeToast: typeof createNativeToast
  requestNotificationPermission: typeof requestNotificationPermission
}) {
  ;({ createNativeToast, requestNotificationPermission } = host)
}
