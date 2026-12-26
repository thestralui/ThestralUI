import {
  getNativeCapabilities,
  guardDrawnControl,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '@thestralui/constants'
import { controlText, getBurnt } from '@thestralui/native'
import { ToastState, type ToastT } from './ToastState'
import type { NativeToastQueue } from './dispatchNativeToast'
import type { CreateNativeToastOptions } from './types'
import { createNativeToast } from './createNativeToast'

let nextToast = 0

type ActiveToast = {
  toast: ToastT
  timer?: ReturnType<typeof setTimeout>
  close?: () => void
  drag?: { remove(): void }
}

// Burnt presents one tagged indicator across Toast roots.
let burntOwner: ActiveToast | undefined

function bridgeId(id: ToastT['id']) {
  // Preserve ordinary string and number IDs. Escape string representations
  // of numbers and the escape prefix itself so the mapping is injective.
  if (typeof id === 'string' && (id.startsWith('#') || String(Number(id)) === id)) {
    return '#' + id
  }
  return String(id)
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
    current.drag?.remove()
    current.close?.()
    ToastState.retire(current.toast)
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
      const title = controlText(
        typeof toast.title === 'function' ? toast.title() : toast.title
      )
      const description = controlText(
        typeof toast.description === 'function' ? toast.description() : toast.description
      )
      const message = title.trim() ? title : controlText(toast.jsx)
      if (!message.trim() && !description.trim()) {
        ToastState.retire(toast)
        nativeControlFailure(
          'Toast',
          'A native toast needs displayable text in its title or description.'
        )
        return true
      }
      const duration =
        toast.duration ?? (type === 'loading' ? Infinity : options.duration)
      const current: ActiveToast = { toast }
      const complete = (selected?: typeof action, timeout = false) => {
        if (active.get(id) !== current) return
        if (selected?.onClick) {
          let prevented = false
          selected.onClick({
            nativeEvent: {},
            get defaultPrevented() {
              return prevented
            },
            preventDefault() {
              prevented = true
            },
            isDefaultPrevented: () => prevented,
          } as React.MouseEvent)
          // Native controls close before notifying JS. Restore a vetoed
          // action only if the callback did not dismiss or replace it.
          if (active.get(id) !== current || ToastState.dismissedToasts.has(id)) return
          if (prevented) {
            active.delete(id)
            this.dispatch(toast, options)
            return
          }
        }
        active.delete(id)
        clearTimeout(current.timer)
        current.drag?.remove()
        if (burntOwner === current) burntOwner = undefined
        if (!toast.promise || selected || !timeout) ToastState.retire(toast)
        if (timeout) toast.onAutoClose?.(toast)
        else toast.onDismiss?.(toast)
      }
      if (ios) {
        // Burnt owns one transient indicator. Never dismiss a replacement
        // in response to an older toast's timeout or a late action callback.
        for (const previous of active.keys()) dismiss(previous)
        active.set(id, current)
        if (action || cancel) {
          const presenter = getNativeCapabilities().modules.ThestralPresentation
          if (!presenter?.alert || !presenter.dismissAlert) {
            active.delete(id)
            ToastState.retire(toast)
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
            .alert({
              id: token,
              title: message,
              message: description || undefined,
              actions,
            })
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
          const presentationID = `toast-${++nextToast}`
          const burnt = getNativeCapabilities().modules.Burnt
          current.drag = burnt?.addListener?.(
            'onToastDragDismiss',
            (event: { presentationID: string }) => {
              if (event.presentationID === presentationID) complete()
            }
          )
          const burntOptions: CreateNativeToastOptions['burntOptions'] & {
            presentationID: string
          } = {
            preset: type === 'error' ? 'error' : type === 'success' ? 'done' : 'none',
            haptic:
              type === 'error' || type === 'success' || type === 'warning'
                ? type
                : 'none',
            ...options.burntOptions,
            ...toast.burntOptions,
            presentationID,
            shouldDismissByDrag:
              toast.dismissible === false
                ? false
                : (toast.burntOptions?.shouldDismissByDrag ??
                  options.burntOptions?.shouldDismissByDrag ??
                  toast.dismissible),
          }
          const present = () =>
            createNativeToast(message, {
              message: description || undefined,
              // Burnt accepts a finite number of seconds. Keep a loading
              // notice until explicitly dismissed or replaced by its result.
              duration: Number.isFinite(duration) ? duration : 2_147_483_647,
              burntOptions,
            })
          burntOwner = current
          current.close = () => {
            if (burntOwner !== current) return
            burntOwner = undefined
            // Burnt's dismissAllAlerts closes SPAlert dialogs, not the
            // SPIndicatorView created by toastAsync. A custom adapter may
            // supply its own close callback without a native Burnt module.
            if (burnt?.dismissToastAsync) void burnt.dismissToastAsync(presentationID)
            else if (!burnt?.toastAsync) getBurnt().state.dismissAllAlerts?.()
          }
          const shown = () => {
            if (active.get(id) === current && Number.isFinite(duration)) {
              current.timer = setTimeout(() => complete(undefined, true), duration)
            }
          }
          const failed = (error: unknown) => {
            if (active.get(id) !== current) return
            active.delete(id)
            current.drag?.remove()
            if (burntOwner === current) burntOwner = undefined
            ToastState.retire(toast)
            // A rejection arrives outside the caller's stack. Report it
            // without throwing a second, unhandled promise rejection.
            if (process.env.NODE_ENV !== 'production') {
              console.error('[ThestralUI] Toast presentation failed', error)
            } else nativeControlFailure('Toast', String(error))
          }
          try {
            const result = present()
            if (result instanceof Promise) result.then(shown, failed)
            else if (result === false) failed('Burnt could not present the notification.')
            else shown()
          } catch (error) {
            failed(error)
          }
        }
      } else if (material?.showToast && material.dismissToast) {
        if (process.env.NODE_ENV !== 'production' && toast.jsx) {
          console.warn(
            '[ThestralUI] Android displays only the text of a custom toast. Omit native for custom views.'
          )
        }
        active.set(id, current)
        const selected = action ?? cancel
        if (
          process.env.NODE_ENV !== 'production' &&
          type !== 'loading' &&
          !description.trim() &&
          !selected?.label?.trim() &&
          (toast.duration != null || !options.usesDefaultDuration) &&
          duration !== 2000 &&
          duration !== 3500
        ) {
          console.warn(
            '[ThestralUI] Android Toast supports only short (about 2000 ms) and long (about 3500 ms) durations. Add a description or action to use a Snackbar with a custom duration.'
          )
        }
        current.close = () => material.dismissToast(bridgeId(id))
        material
          .showToast({
            id: bridgeId(id),
            title: message,
            description: description || undefined,
            // Snackbar.LENGTH_INDEFINITE. Infinity cannot cross an integer bridge.
            duration: Number.isFinite(duration) ? duration : -2,
            ...(type === 'loading' && { loading: true }),
            action: action?.label,
            cancel: cancel?.label,
          })
          .then(
            (result: string) =>
              complete(
                result === 'action' ? action : result === 'cancel' ? cancel : undefined,
                result === 'timeout'
              ),
            (error: unknown) => {
              if (active.get(id) !== current) return
              active.delete(id)
              ToastState.retire(toast)
              nativeControlFailure('Toast', String(error))
            }
          )
      }
      return true
    },
  }
}
