import type { Toasts } from '@thestralui/contracts/system-ui/toasts'

export let createNativeToast: Toasts['createNativeToast']

export function bindNotifications(host: { createNativeToast: typeof createNativeToast }) {
  createNativeToast = host.createNativeToast
}
