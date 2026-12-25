import {
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '@thestralui/constants'
import { controlText, getBurnt } from '@thestralui/native'
import type { ToastT } from './ToastState'
import type { NativeToastQueue } from './dispatchNativeToast'
import { createNativeToast } from './createNativeToast'

let nextToast = 0

type ActiveToast = {
  toast: ToastT
  timer?: ReturnType<typeof setTimeout>
  close?: () => void
}

export function createNativeToastQueue(): NativeToastQueue {
  const entry = resolveControl('Toast')
  const linked = validateNativeControls(['Toast'])
  const ios = entry.kind === 'drawn' && guardDrawnControl('Toast', entry.reason)
  const material =
    linked && entry.kind === 'native' && getNativeCapabilities().modules[entry.module]
  if (ios && (!getBurnt().isEnabled || !getBurnt().state.toast)) {
    nativeControlFailure(
      'Toast',
      "Missing native module Burnt. Import '@thestralui/native/setup-burnt' and rebuild the app."
    )
  } else if (material && (!material.showToast || !material.dismissToast)) {
    nativeControlFailure(
      'Toast',
      'Missing showToast or dismissToast on ThestralMaterialControls. Rebuild the app.'
    )
  }

  const active = new Map<ToastT['id'], ActiveToast>()
  function dismiss(id: ToastT['id'], notify = true) {
    const current = active.get(id)
    if (!current) return
    active.delete(id)
    clearTimeout(current.timer)
    current.close?.()
    if (notify) current.toast.onDismiss?.(current.toast)
  }
  return {
    dismiss,
    dispose() {
      for (const id of active.keys()) dismiss(id, false)
    },
    dispatch(toast, options) {
      const { id, action, cancel, type } = toast
      dismiss(id, false)
      if (ios && type === 'loading') return true
      const title = controlText(
        typeof toast.title === 'function' ? toast.title() : toast.title
      )
      const description = controlText(
        typeof toast.description === 'function' ? toast.description() : toast.description
      )
      const duration = toast.duration ?? options.duration
      const current: ActiveToast = { toast }
      const complete = (selected?: typeof action) => {
        if (active.get(id) !== current) return
        active.delete(id)
        if (selected) {
          selected.onClick?.({ nativeEvent: {} } as React.MouseEvent)
          toast.onDismiss?.(toast)
        } else toast.onAutoClose?.(toast)
      }
      if (ios) {
        // Burnt owns one transient alert window. Never dismiss a replacement
        // in response to an older toast's timeout or a late action callback.
        for (const previous of active.keys()) dismiss(previous)
        active.set(id, current)
        if (action || cancel) {
          const presenter = getNativeCapabilities().modules.ThestralPresentation
          if (!presenter?.alert || !presenter.dismissAlert) {
            active.delete(id)
            nativeControlFailure(
              'Toast',
              'Action toasts require ThestralPresentation.alert and dismissAlert. Rebuild the app.'
            )
            return true
          }
          // The public id may be reused while UIKit is still dismissing its predecessor.
          const token = `toast-${++nextToast}`
          current.close = () => void presenter.dismissAlert(token)
          const actions: { id: string; title: string; role?: string }[] = []
          const cancelTitle = cancel?.label ?? options.closeLabel
          if (cancelTitle != null)
            actions.push({ id: 'cancel', title: cancelTitle, role: 'cancel' })
          if (action) actions.push({ id: 'action', title: action.label })
          void presenter
            .alert({ id: token, title, message: description || undefined, actions })
            .then(
              (result: { action: string | null }) =>
                complete(
                  result.action === 'action'
                    ? action
                    : result.action === 'cancel'
                      ? cancel
                      : undefined
                ),
              () => complete()
            )
        } else {
          createNativeToast(title, {
            message: description || undefined,
            duration,
            burntOptions: {
              preset: type === 'error' ? 'error' : type === 'success' ? 'done' : 'none',
              haptic:
                type === 'error' || type === 'success' || type === 'warning'
                  ? type
                  : 'none',
              shouldDismissByDrag: toast.dismissible,
              ...options.burntOptions,
              ...toast.burntOptions,
            },
          })
          current.close = () => getBurnt().state.dismissAllAlerts?.()
          if (Number.isFinite(duration)) current.timer = setTimeout(complete, duration)
        }
      } else if (material?.showToast && material.dismissToast) {
        const message = title.trim() ? title : controlText(toast.jsx)
        if (process.env.NODE_ENV !== 'production' && toast.jsx) {
          console.warn(
            '[ThestralUI] Android displays only the text of a custom toast. Omit native for custom views.'
          )
        }
        if (!message.trim() && !description.trim()) {
          nativeControlFailure(
            'Toast',
            'A native toast needs displayable text in its title or description.'
          )
          return true
        }
        active.set(id, current)
        if (process.env.NODE_ENV !== 'production' && action && cancel) {
          console.warn(
            '[ThestralUI] Android Snackbar supports one action. Using action instead of cancel.'
          )
        }
        const selected = action ?? cancel
        // ToastState merges a promise result into its loading record, including
        // the indefinite loading duration. The result uses the root timeout.
        const requestedDuration =
          type !== 'loading' && toast.promise && toast.duration === Infinity
            ? undefined
            : toast.duration
        const snackbarDuration =
          requestedDuration ?? (type === 'loading' ? Infinity : options.duration)
        if (
          process.env.NODE_ENV !== 'production' &&
          type !== 'loading' &&
          !description.trim() &&
          !selected?.label?.trim() &&
          (requestedDuration != null || !options.usesDefaultDuration) &&
          snackbarDuration !== 2000 &&
          snackbarDuration !== 3500
        ) {
          console.warn(
            '[ThestralUI] Android Toast supports only short (about 2000 ms) and long (about 3500 ms) durations. Add a description or action to use a Snackbar with a custom duration.'
          )
        }
        current.close = () => material.dismissToast(String(id))
        material
          .showToast({
            id: String(id),
            title: message,
            description: description || undefined,
            // Snackbar.LENGTH_INDEFINITE. Infinity cannot cross an integer bridge.
            duration: Number.isFinite(snackbarDuration) ? snackbarDuration : -2,
            ...(type === 'loading' && { loading: true }),
            action: selected?.label,
          })
          .then(
            (result: string) => complete(result === 'action' ? selected : undefined),
            (error: unknown) => {
              if (active.get(id) !== current) return
              active.delete(id)
              nativeControlFailure('Toast', String(error))
            }
          )
      }
      return true
    },
  }
}
