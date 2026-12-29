import { checkedRuntime } from '../../../runtime/runtime'
import { requestFrame } from '../../../runtime/frames'
import type React from 'react'
import type { CreateNativeToastOptions, NativeToastRef } from './toast.types'

export type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info' | 'loading'

export interface ToastT {
  id: string | number
  toasterId?: string
  title: React.ReactNode | (() => React.ReactNode)
  description?: React.ReactNode | (() => React.ReactNode)
  type?: ToastType
  icon?: React.ReactNode
  jsx?: React.ReactElement
  dismissible?: boolean
  duration?: number
  promise?: PromiseT
  action?: ToastAction
  cancel?: ToastAction
  closeButton?: boolean
  onDismiss?: (toast: ToastT) => void
  onAutoClose?: (toast: ToastT) => void
  // internal
  delete?: boolean
  // style overrides
  style?: React.CSSProperties
  className?: string
  // native options
  burntOptions?: CreateNativeToastOptions['burntOptions']
  notificationOptions?: CreateNativeToastOptions['notificationOptions']
  /** Custom user data */
  data?: Record<string, unknown>
}

export interface ToastAction {
  label: string
  onClick?: (event: React.MouseEvent) => void
}

export interface ToastToDismiss {
  id: string | number
  dismiss: true
}

// Internal observer event. A route change retires the old card without
// firing its dismissal handlers or scheduling an exit animation.
export type ToastUpdate = ToastT | ToastToDismiss | { id: ToastT['id']; move: true }

export type ExternalToast = Omit<
  ToastT,
  'id' | 'title' | 'type' | 'delete' | 'promise'
> & {
  id?: string | number
}

export type PromiseT<Data = any> = Promise<Data> | (() => Promise<Data>)

export interface PromiseData<Data = any> {
  loading?: React.ReactNode | (() => React.ReactNode)
  success?: React.ReactNode | ((data: Data) => React.ReactNode)
  error?: React.ReactNode | ((error: any) => React.ReactNode)
  description?: React.ReactNode | ((data: any) => React.ReactNode)
  finally?: () => void
}

type TitleT = React.ReactNode | (() => React.ReactNode)

function createObserver() {
  let counter = 1
  let disposed = false
  const native: { next: number; indicator?: object } = { next: 0 }
  function dispose() {
    disposed = true
    subscribers.clear()
    toasts.clear()
    dismissedToasts.clear()
    native.indicator = undefined
  }
  const subscribers = new Set<(toast: ToastUpdate) => void>()
  const toasts = new Map<ToastT['id'], ToastT>()
  const dismissedToasts: Set<string | number> = new Set()

  /**
   * Subscribe to toast state changes.
   * Returns an unsubscribe function.
   */
  const subscribe = (subscriber: (toast: ToastUpdate) => void) => {
    const notify = (update: ToastUpdate) => subscriber(update)
    subscribers.add(notify)
    return () => { subscribers.delete(notify) }
  }

  const nextId = () => {
    while (toasts.has(counter)) counter++
    return counter++
  }

  const resolveId = (id: ExternalToast['id']) =>
    id == null || id === '' ? nextId() : id.valueOf()

  const create = (
    data: ExternalToast & {
      title?: TitleT
      type?: ToastType
      promise?: PromiseT
      jsx?: React.ReactElement
    }
  ) => {
    const id = resolveId(data.id)
    const prior = toasts.get(id)
    const dismissed = dismissedToasts.delete(id)
    const moved =
      prior && (dismissed || 'toasterId' in data) && data.toasterId !== prior.toasterId
    const previous = moved || dismissed ? undefined : prior
    const next: ToastT = {
      ...previous,
      ...data,
      id,
      title: data.title,
      dismissible: data.dismissible ?? previous?.dismissible ?? true,
    }
    if (previous?.promise && !data.promise) {
      delete next.promise
      if (data.duration == null) delete next.duration
    }
    if (!data.jsx) delete next.jsx

    // Commit before notifying. A subscriber may synchronously replace this
    // same ID, and that newer publication must win for every later subscriber.
    toasts.set(id, next)
    if (moved) {
      for (const subscriber of [...subscribers]) subscriber({ id, move: true })
    }
    for (const subscriber of [...subscribers]) {
      if (toasts.get(id) !== next || dismissedToasts.has(id)) break
      subscriber(next)
    }
    return id
  }

  // Completion belongs to a particular presentation, never to a later
  // notification that happens to reuse its public ID.
  const retire = (toast: ToastT) => {
    if (toasts.get(toast.id) !== toast || dismissedToasts.has(toast.id)) return false
    dismissedToasts.add(toast.id)
    return true
  }

  const dismiss = (id?: string | number) => {
    // Object.assign attaches unwrap to a boxed numeric promise handle.
    id = id?.valueOf()
    for (const item of id === undefined ? getActiveToasts() : [toasts.get(id)]) {
      if (!item || !retire(item)) continue
      const notify = () => {
        if (disposed) return
        for (const subscriber of [...subscribers]) {
          if (!dismissedToasts.has(item.id) || toasts.get(item.id) !== item) return
          subscriber({ id: item.id, dismiss: true })
        }
        item.onDismiss?.(item)
      }
      if (id === undefined) notify()
      else requestFrame(notify)
    }
    return id
  }

  /**
   * Show a toast for a promise, automatically transitioning through
   * loading -> success/error states
   */
  const promise = <ToastData>(
    promise: PromiseT<ToastData>,
    options: PromiseData<ToastData> = {}
  ):
    | { unwrap: () => Promise<ToastData> }
    | (string & { unwrap: () => Promise<ToastData> })
    | (number & { unwrap: () => Promise<ToastData> })
    | undefined => {
    const id =
      options.loading === undefined
        ? undefined
        : create({
            promise,
            type: 'loading',
            title: options.loading,
            description:
              typeof options.description !== 'function' ? options.description : undefined,
            duration: Infinity,
          })

    const operation = (async () => typeof promise === 'function' ? promise() : promise)()

    const ownsNotice = () =>
      !disposed &&
      (id === undefined ||
        (!dismissedToasts.has(id) &&
          toasts.get(id)?.promise === promise))

    const present = async (type: 'success' | 'error', value: any) => {
      if (!ownsNotice()) return
      const format = options[type]
      if (format === undefined) return
      const title = typeof format === 'function' ? await format(value) : format
      const description =
        typeof options.description === 'function'
          ? await options.description(value)
          : options.description
      if (ownsNotice()) create({ id, type, title, description })
    }

    // A presentation failure cannot change the result of the user's task.
    // Wait for the UI to settle before unwrapping that original result.
    const settled = operation
      .then(
        (value) =>
          value && typeof value === 'object' && 'ok' in value && value.ok === false && 'status' in value && typeof value.status === 'number'
            ? present('error', `HTTP error! status: ${value.status}`)
            : present('success', value),
        (error) => present('error', error)
      )
      .catch((error) => {
        if (process.env.NODE_ENV !== 'production')
          console.warn('[ThestralUI] Toast formatter failed', error)
      })
      .finally(() => {
        if (id !== undefined && ownsNotice()) dismiss(id)
        options.finally?.()
      })
    const unwrap = () => settled.then(() => operation)

    return Object.assign(id ?? {}, { unwrap })
  }

  /**
   * Show a custom JSX toast
   */
  const custom = (jsx: (id: string | number) => React.ReactElement, data?: ExternalToast) => {
    const id = resolveId(data?.id)
    return create({ jsx: jsx(id), ...data, id })
  }

  /**
   * Get all active (non-dismissed) toasts
   */
  const getActiveToasts = () => {
    return [...toasts.values()].filter((toast) => !dismissedToasts.has(toast.id))
  }

  /**
   * Get full toast history
   */
  const getHistory = (): ToastT[] => {
    return [...toasts.values()].map((item) => ({ ...item }))
  }
  return { dispose, subscribe, create, retire, dismiss, promise, custom, getActiveToasts, getHistory, native, dismissedToasts }
}

function queue() {
  return ((checkedRuntime().systemUi ??= {}).toasts ??= createObserver()) as ReturnType<typeof createObserver>
}

// Subscribe to the current runtime. The returned cleanup retains its original queue.
export const ToastState = {
  get subscribe() {
    return queue().subscribe
  },
  get retire() {
    return queue().retire
  },
  get dismissedToasts() {
    return queue().dismissedToasts
  },
  get dismiss() {
    return queue().dismiss
  },
  get native() {
    return queue().native
  },
}

function message(type: ToastType) {
  return (title: TitleT, data?: ExternalToast) => queue().create({ ...data, title, type })
}

/**
 * Main toast API - call directly or use methods like toast.success()
 *
 * @example
 * // basic usage
 * toast('Hello world')
 *
 * // with type
 * toast.success('Saved!')
 * toast.error('Something went wrong')
 *
 * // with options
 * toast('Hello', { duration: 5000 })
 *
 * // promise toast
 * toast.promise(fetch('/api'), {
 *   loading: 'Loading...',
 *   success: 'Done!',
 *   error: 'Failed'
 * })
 *
 * // custom JSX
 * toast.custom((id) => <MyToast id={id} />)
 *
 * // dismiss
 * const id = toast('Hello')
 * toast.dismiss(id)
 * toast.dismiss() // dismiss all
 */
function createToast() {
  const toastFunction = message('default')
  return Object.assign(toastFunction, {
    success: message('success'),
    error: message('error'),
    warning: message('warning'),
    info: message('info'),
    loading: message('loading'),
    promise: <Data>(promise: PromiseT<Data>, options?: PromiseData<Data>) =>
      queue().promise(promise, options),
    custom: (jsx: (id: string | number) => React.ReactElement, data?: ExternalToast) =>
      queue().custom(jsx, data),
    dismiss: (id?: string | number) => queue().dismiss(id),
    message: toastFunction,
    getHistory: () => queue().getHistory(),
    getToasts: () => queue().getActiveToasts(),
  })
}

export const toast = /* @__PURE__ */ createToast()

export type { NativeToastRef }
