'use client'

// @thestralui/toast — the unstyled composable + imperative toast API. Most apps
// should import the styled version from `thestralui` instead; this package is the
// behavior layer the skin is built on.
//
// The old imperative surface (ToastProvider/ToastViewport/useToastController/
// useToastState) was removed in v3; see the upgrade guide. Native OS toasts are
// optional. Pass `native` to opt in and install `burnt` only on iOS.

// composable component API
export { Toast, useToasts, useToastItem } from './toast-composable'
export type {
  ToastRootProps,
  ToastViewportProps,
  ToastItemProps,
  ToastItemRenderProps,
  ToastListProps,
  ToastPosition,
  ToastIcons,
} from './toast-composable'

// imperative API
export { toast } from './toast-state'
export type {
  ToastT,
  ToastType,
  ToastToDismiss,
  ExternalToast,
  PromiseT,
  PromiseData,
  ToastAction,
} from './toast-state'

export type { SwipeDirection } from './toast.types'
export type {
  BurntToastOptions,
  CreateNativeToastOptions,
  NativeToastRef,
} from './toast.types'
export { requestNotificationPermission } from '../../../runtime/ports/notifications'
