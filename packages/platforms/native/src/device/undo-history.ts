type Direction = 'undo' | 'redo'
type Replay = { owner: number; id: number; redo: boolean }

interface UndoBridge {
  registerUndo?(owner: number, id: number, title: string): Promise<boolean>
  performUndo(owner: number, redo: boolean, id: number): Promise<boolean>
  clearUndo(owner: number): void
  addListener(name: 'onUndoReplay', fn: (event: Replay) => void): { remove(): void }
}

// IDs belong to the bridge sending replay events. Other windows can share it.
const owners = new WeakMap<UndoBridge, number>()
export function nativeHistory(bridge?: UndoBridge) {
  if (!bridge?.registerUndo) return
  const owner = (owners.get(bridge) ?? 0) + 1
  owners.set(bridge, owner)
  return {
    register: (id: number, title: string) => bridge.registerUndo!(owner, id, title),
    perform: (direction: Direction, id: number) =>
      bridge.performUndo(owner, direction === 'redo', id),
    clear: () => bridge.clearUndo(owner),
    subscribe(fn: (id: number, direction: Direction) => void) {
      const sub = bridge.addListener('onUndoReplay', (event) => {
        if (owner === event.owner) fn(event.id, event.redo ? 'redo' : 'undo')
      })
      return () => sub.remove()
    },
  }
}
