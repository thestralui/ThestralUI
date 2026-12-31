import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls'
type Direction = 'undo' | 'redo'
type Replay = { owner: number; id: number; redo: boolean }

interface UndoBridge {
  registerUndo?(owner: number, id: number, title: string): Promise<boolean>
  performUndo(owner: number, redo: boolean, id: number): Promise<boolean>
  clearUndo(owner: number): void
  addListener(name: 'onUndoReplay', fn: (event: Replay) => void): { remove(): void }
}

export function nativeHistory(bridge: UndoBridge | undefined, host: BridgeOwner) {
  if (!bridge?.registerUndo) return
  const owner = host.next(bridge)
  let clear: (() => void) | undefined
  return {
    register: (id: number, title: string) => bridge.registerUndo!(owner, id, title),
    perform: (direction: Direction, id: number) =>
      bridge.performUndo(owner, direction === 'redo', id),
    clear: () => clear?.(),
    subscribe(fn: (id: number, direction: Direction) => void) {
      clear = host.track(() => bridge.clearUndo(owner))
      const sub = bridge.addListener('onUndoReplay', (event) => {
        if (owner === event.owner) fn(event.id, event.redo ? 'redo' : 'undo')
      })
      return host.track(() => sub.remove())
    },
  }
}
