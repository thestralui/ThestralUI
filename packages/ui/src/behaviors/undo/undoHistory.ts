import { useEffect, useState, useSyncExternalStore } from 'react'

type Direction = 'undo' | 'redo'
interface Change {
  id: number
  undo: () => void
  redo: () => void
}
export interface NativeHistory {
  register: (id: number, title: string) => void | Promise<boolean>
  perform: (direction: Direction, id: number) => void | Promise<boolean>
  subscribe: (fn: (id: number, direction: Direction) => void) => () => void
  clear: () => void
}

export class UndoHistory {
  // The native bridge filters by owner before delivering a replay.
  private nextID = 0
  private past: Change[] = []
  private future: Change[] = []
  private listeners = new Set<() => void>()
  constructor(private native?: NativeHistory) {}

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  get availability() {
    return (this.past.length ? 1 : 0) | (this.future.length ? 2 : 0)
  }
  record(title: string, undo: () => void, redo: () => void) {
    const id = ++this.nextID
    this.past.push({ id, undo, redo })
    this.future.length = 0
    void this.native?.register(id, title)?.catch(() => false)
    this.listeners.forEach((fn) => fn())
  }

  replay = (id: number, direction: Direction) => {
    const [from, to] =
      direction === 'undo' ? [this.past, this.future] : [this.future, this.past]
    const change = from.at(-1)
    if (change?.id !== id) return
    from.pop()
    to.push(change)
    change[direction]()
    this.listeners.forEach((fn) => fn())
  }

  perform = (direction: Direction) => {
    const change = (direction === 'undo' ? this.past : this.future).at(-1)
    if (!change) return
    if (!this.native) return this.replay(change.id, direction)
    const local = () => this.replay(change.id, direction)
    void this.native.perform(direction, change.id)?.then((handled) => {
      if (!handled) local()
    }, local)
  }
}

export function useHistory(makeNative?: () => NativeHistory | undefined) {
  const [native] = useState(() => makeNative?.())
  const [history] = useState(() => new UndoHistory(native))
  useEffect(() => {
    const remove = native?.subscribe(history.replay)
    return () => {
      remove?.()
      native?.clear()
    }
  }, [history, native])
  const availability = useSyncExternalStore(
    history.subscribe,
    () => history.availability,
    () => 0
  )
  return { history, canUndo: !!(availability & 1), canRedo: !!(availability & 2) }
}
