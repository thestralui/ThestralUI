import {
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '@thestralui/constants'
import { controlText, getBurnt } from '@thestralui/native'
import { Alert } from 'react-native'
import type { ToastT } from './ToastState'
import type { NativeToastQueue } from './dispatchNativeToast'
import { createNativeToast } from './createNativeToast'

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
      if (type === 'loading') return true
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
          Alert.alert(title, description, [
            { text: cancel?.label, style: 'cancel', onPress: () => complete(cancel) },
            ...(action ? [{ text: action.label, onPress: () => complete(action) }] : []),
          ])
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
        active.set(id, current)
        const selected = action ?? cancel
        current.close = () => material.dismissToast(String(id))
        material
          .showToast({
            id: String(id),
            title,
            description: description || undefined,
            duration,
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
