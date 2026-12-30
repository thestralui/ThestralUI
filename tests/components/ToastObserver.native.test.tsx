import { afterEach, expect, test, vi } from 'vitest'
import { ToastState, toast } from '@thestralui/ui/components/overlays/toast/toast-state'

afterEach(() => {
  toast.dismiss()
})

test('automatic IDs skip explicitly reserved numbers', () => {
  const next = Number(toast('base')) + 1
  toast('reserved', { id: next })
  expect(toast('automatic')).not.toBe(next)
  expect(toast.getToasts().find((t) => t.id === next)?.title).toBe('reserved')
})

test('a synchronous subscriber can publish during a same-ID replacement', () => {
  const id = toast('first')
  const unsubscribe = ToastState.subscribe((update) => {
    if ('title' in update && update.title === 'second') toast('third', { id })
  })
  try {
    toast('second', { id })
    expect(toast.getToasts().find((t) => t.id === id)?.title).toBe('third')
  } finally {
    unsubscribe()
  }
})

test('partial updates preserve dismissibility', () => {
  const id = toast('locked', { dismissible: false })
  toast('updated', { id })
  expect(toast.getToasts().find((t) => t.id === id)?.dismissible).toBe(false)
})

test('a plain update clears the previous status', () => {
  const id = toast.loading('loading')
  toast('complete', { id })
  expect(toast.getToasts().find((t) => t.id === id)?.type).toBe('default')
})

test('reusing a dismissed ID clears private fields and old actions', () => {
  const id = toast('old', { action: { label: 'Pay' }, data: { private: true } })
  toast.dismiss(id)
  toast('new', { id })
  const item = toast.getToasts().find((t) => t.id === id)!
  expect(item.action).toBeUndefined()
  expect(item.data).toBeUndefined()
})

test('dismiss all clears the public list of active notifications', () => {
  toast('active')
  toast.dismiss()
  expect(toast.getToasts()).toEqual([])
})

test('consumers cannot mutate the store by editing history', () => {
  const id = toast('protected')
  const history = toast.getHistory()
  history.at(-1)!.title = 'corrupt'
  history.length = 0
  expect(toast.getToasts().find((t) => t.id === id)?.title).toBe('protected')
})

test('a lazy task still runs without message options', async () => {
  const task = vi.fn(async () => 5)
  const result = toast.promise(task)
  expect(task).toHaveBeenCalledOnce()
  await expect(result?.unwrap()).resolves.toBe(5)
})

test('a synchronous task error rejects unwrap and finalizes the notice', async () => {
  const done = vi.fn()
  const result = toast.promise(
    () => {
      throw Error('offline')
    },
    { loading: 'wait', finally: done }
  )
  await expect(result?.unwrap()).rejects.toThrow('offline')
  expect(done).toHaveBeenCalledOnce()
  expect(toast.getToasts().some((t) => t.id === Number(result))).toBe(false)
})

test('a failed success formatter cannot turn a successful task into a failure', async () => {
  const result = toast.promise(Promise.resolve(5), {
    loading: 'wait',
    success: () => {
      throw Error('formatting failed')
    },
  })
  await expect(result?.unwrap()).resolves.toBe(5)
  expect(toast.getToasts().some((t) => t.id === Number(result))).toBe(false)
})

test('promise results no longer have the loading duration or operation', async () => {
  const result = toast.promise(Promise.resolve(5), { loading: 'wait', success: 'done' })
  await result?.unwrap()
  const item = toast.getToasts().find((t) => t.id === Number(result))!
  expect(item.duration).toBeUndefined()
  expect(item.promise).toBeUndefined()
})

test('HTTP failure without an error message retires the loading notice', async () => {
  const result = toast.promise(Promise.resolve({ ok: false, status: 500 }), {
    loading: 'wait',
  })
  await result?.unwrap()
  expect(toast.getToasts().some((t) => t.id === Number(result))).toBe(false)
})

test('late promise cleanup cannot dismiss a replacement in the same channel', async () => {
  const result = toast.promise(Promise.resolve(5), { loading: 'wait' })
  toast('replacement', { id: Number(result) })
  await result?.unwrap()
  expect(toast.getToasts().find((t) => t.id === Number(result))?.title).toBe(
    'replacement'
  )
})

test('a returned promise handle can directly dismiss the loading notice', async () => {
  const result = toast.promise(Promise.resolve(5), { loading: 'wait', success: 'done' })!
  toast.dismiss(result as number)
  expect(toast.getToasts().some((t) => t.id === Number(result))).toBe(false)
  await result.unwrap()
  expect(toast.getToasts().some((t) => t.id === Number(result))).toBe(false)
})

test('an empty custom ID is normalized before rendering and can dismiss its own toast', () => {
  const content = vi.fn((id: string | number) => <>{id}</>)
  const id = toast.custom(content, { id: '' })
  expect(id).toEqual(expect.any(Number))
  expect(content).toHaveBeenCalledWith(id)
  expect(toast.getToasts().map((item) => item.id)).toContain(id)
  toast.dismiss(id)
  expect(toast.getToasts()).toHaveLength(0)
})

test('publication before the first provider survives its subscription', () => {
  const id = toast('before mount')
  const listener = vi.fn()
  const unsubscribe = ToastState.subscribe(listener)
  try {
    expect(toast.getToasts()).toContainEqual(
      expect.objectContaining({ id, title: 'before mount' })
    )
    toast('after mount', { id })
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id, title: 'after mount' })
    )
    expect(toast.getToasts().filter((item) => item.id === id)).toHaveLength(1)
  } finally {
    unsubscribe()
  }
})
