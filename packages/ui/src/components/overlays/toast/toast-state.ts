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

class Observer {
  private counter = 1
  private disposed = false
  native: { next: number; indicator?: object } = { next: 0 }
  dispose() {
    this.disposed = true
    this.subscribers.length = this.toasts.length = 0
    this.dismissedToasts.clear()
    this.native.indicator = undefined
  }
  subscribers: Array<(toast: ToastUpdate) => void> = []
  toasts: ToastT[] = []
  dismissedToasts: Set<string | number> = new Set()

  /**
   * Subscribe to toast state changes.
   * Returns an unsubscribe function.
   */
  subscribe = (subscriber: (toast: ToastUpdate) => void) => {
    this.subscribers.push(subscriber)

    return () => {
      const index = this.subscribers.indexOf(subscriber)
      if (index > -1) {
        this.subscribers.splice(index, 1)
      }
    }
  }

  private nextId = () => {
    while (this.toasts.some((item) => item.id === this.counter)) this.counter++
    return this.counter++
  }

  private resolveId = (id: ExternalToast['id']) =>
    id == null || id === '' ? this.nextId() : id.valueOf()

  create = (
    data: ExternalToast & {
      title?: TitleT
      type?: ToastType
      promise?: PromiseT
      jsx?: React.ReactElement
    }
  ) => {
    const id = this.resolveId(data.id)
    const index = this.toasts.findIndex((item) => item.id === id)
    const prior = this.toasts[index]
    const dismissed = this.dismissedToasts.delete(id)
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
    if (index < 0) this.toasts.push(next)
    else this.toasts[index] = next
    if (moved) {
      for (const subscriber of this.subscribers.slice()) subscriber({ id, move: true })
    }
    for (const subscriber of this.subscribers.slice()) {
      if (!this.toasts.includes(next) || this.dismissedToasts.has(id)) break
      subscriber(next)
    }
    return id
  }

  // Completion belongs to a particular presentation, never to a later
  // notification that happens to reuse its public ID.
  retire = (toast: ToastT) => {
    if (!this.toasts.includes(toast) || this.dismissedToasts.has(toast.id)) return false
    this.dismissedToasts.add(toast.id)
    return true
  }

  dismiss = (id?: string | number) => {
    // Object.assign attaches unwrap to a boxed numeric promise handle.
    id = id?.valueOf()
    const targets =
      id === undefined
        ? this.getActiveToasts()
        : this.toasts.filter((item) => item.id === id)
    for (const item of targets) {
      if (!this.retire(item)) continue
      const notify = () => {
        if (this.disposed) return
        for (const subscriber of this.subscribers.slice()) {
          if (!this.dismissedToasts.has(item.id) || !this.toasts.includes(item)) return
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
  promise = <ToastData>(
    promise: PromiseT<ToastData>,
    data?: PromiseData<ToastData>
  ):
    | { unwrap: () => Promise<ToastData> }
    | (string & { unwrap: () => Promise<ToastData> })
    | (number & { unwrap: () => Promise<ToastData> })
    | undefined => {
    const options = data ?? {}
    const id =
      options.loading === undefined
        ? undefined
        : this.create({
            promise,
            type: 'loading',
            title: options.loading,
            description:
              typeof options.description !== 'function' ? options.description : undefined,
            duration: Infinity,
          })

    let operation: Promise<ToastData>
    try {
      operation = Promise.resolve(typeof promise === 'function' ? promise() : promise)
    } catch (error) {
      operation = Promise.reject(error)
    }

    const ownsNotice = () =>
      !this.disposed &&
      (id === undefined ||
        (!this.dismissedToasts.has(id) &&
          this.toasts.some((item) => item.id === id && item.promise === promise)))

    const present = async (type: 'success' | 'error', value: any) => {
      if (!ownsNotice()) return
      const format = options[type]
      if (format === undefined) return
      const title = typeof format === 'function' ? await format(value) : format
      const description =
        typeof options.description === 'function'
          ? await options.description(value)
          : options.description
      if (ownsNotice()) this.create({ id, type, title, description })
    }

    // A presentation failure cannot change the result of the user's task.
    // Wait for the UI to settle before unwrapping that original result.
    const settled = operation
      .then(
        (value) =>
          isHttpResponse(value) && !value.ok
            ? present('error', `HTTP error! status: ${value.status}`)
            : present('success', value),
        (error) => present('error', error)
      )
      .catch((error) => {
        if (process.env.NODE_ENV !== 'production')
          console.warn('[ThestralUI] Toast formatter failed', error)
      })
      .finally(() => {
        if (id !== undefined && ownsNotice()) this.dismiss(id)
        options.finally?.()
      })
    const unwrap = () => settled.then(() => operation)

    if (typeof id !== 'string' && typeof id !== 'number') {
      return { unwrap }
    } else {
      return Object.assign(id, { unwrap })
    }
  }

  /**
   * Show a custom JSX toast
   */
  custom = (jsx: (id: string | number) => React.ReactElement, data?: ExternalToast) => {
    const id = this.resolveId(data?.id)
    this.create({ jsx: jsx(id), ...data, id })
    return id
  }

  /**
   * Get all active (non-dismissed) toasts
   */
  getActiveToasts = () => {
    return this.toasts.filter((toast) => !this.dismissedToasts.has(toast.id))
  }

  /**
   * Get full toast history
   */
  getHistory = (): ToastT[] => {
    return this.toasts.map((item) => ({ ...item }))
  }
}

function isHttpResponse(data: any): data is { ok: boolean; status: number } {
  return (
    data &&
    typeof data === 'object' &&
    'ok' in data &&
    typeof data.ok === 'boolean' &&
    'status' in data &&
    typeof data.status === 'number'
  )
}

function queue() {
  const runtime = checkedRuntime()
  runtime.systemUi ??= {}
  return (runtime.systemUi.toasts ??= new Observer()) as Observer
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

function toastFunction(title: TitleT, data?: ExternalToast) {
  return queue().create({ ...data, title, type: 'default' })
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
  return Object.assign(toastFunction, {
    success: (title: TitleT, data?: ExternalToast) =>
      queue().create({ ...data, title, type: 'success' }),
    error: (title: TitleT, data?: ExternalToast) =>
      queue().create({ ...data, title, type: 'error' }),
    warning: (title: TitleT, data?: ExternalToast) =>
      queue().create({ ...data, title, type: 'warning' }),
    info: (title: TitleT, data?: ExternalToast) =>
      queue().create({ ...data, title, type: 'info' }),
    loading: (title: TitleT, data?: ExternalToast) =>
      queue().create({ ...data, title, type: 'loading' }),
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
