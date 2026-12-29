import { observeNotification } from '../../../runtime/ports/notification-lifetime'
import { ToastState, type ToastT } from './toast-state'
import type { BurntToastOptions } from './toast.types'
import { createNativeToast } from '../../../runtime/ports/notifications'

export interface NativeToastQueue {
  dispatch(
    toast: ToastT,
    opts: {
      duration: number
      closeLabel?: string
      usesDefaultDuration?: boolean
      burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>
      notificationOptions?: NotificationOptions
    }
  ): boolean
  dismiss(id: ToastT['id'], notify?: boolean): void
  dispose(): void
}

type Completion = 'manual' | 'timed' | 'silent'

export function createNativeToastQueue(): NativeToastQueue {
  // The same ID can move from a browser notification to a rendered card and
  // back. Only its current presentation may complete a notice.
  const active = new Map<ToastT['id'], (reason: Completion) => void>()
  function dismiss(id: ToastT['id'], notify = true) {
    active.get(id)?.(notify ? 'manual' : 'silent')
  }
  return {
    dismiss,
    dispose() {
      for (const id of active.keys()) dismiss(id, false)
    },
    dispatch(toast, opts) {
      const { id } = toast
      dismiss(id, false)
      if (toast.action || toast.cancel || toast.jsx) return false
      const title = typeof toast.title === 'function' ? toast.title() : toast.title
      if (typeof title !== 'string') return false
      const message =
        typeof toast.description === 'function' ? toast.description() : toast.description
      if (message != null && typeof message !== 'string') return false
      const duration =
        toast.type === 'loading' ? Infinity : (toast.duration ?? opts.duration)
      const result = createNativeToast(title, {
        message: typeof message === 'string' ? message : undefined,
        duration,
        notificationOptions: {
          ...opts.notificationOptions,
          ...toast.notificationOptions,
        },
      })
      if (
        typeof result !== 'object' ||
        !('nativeToastRef' in result) ||
        !result.nativeToastRef
      )
        return false

      const notification = result.nativeToastRef
      let timer: ReturnType<typeof setTimeout> | undefined
      const onClose = () => finish('manual', true)
      function finish(reason: Completion, closed = false) {
        if (active.get(id) !== finish) return
        active.delete(id)
        clearTimeout(timer)
        release(closed)
        if (!ToastState.retire(toast) || reason === 'silent') return
        if (reason === 'timed') toast.onAutoClose?.(toast)
        else toast.onDismiss?.(toast)
      }

      active.set(id, finish)
      const release = observeNotification(notification, onClose)
      if (Number.isFinite(duration)) timer = setTimeout(() => finish('timed'), duration)
      return true
    },
  }
}
