import { useEffect, useState } from 'react'

export interface CardMoveOptions {
  /** Application-local identifier carried by a drag. */
  value?: string
  onDrop?: (value: string) => void
  onDragChange?: (dragging: boolean) => void
}

type Move<Control> = { source: Control; value: string; finish(): void }

// Each document has one active keyboard move. A source unmount or value
// change releases its listeners before a different control can take over.
export function createUseCardMove<
  Control extends { focus(): void },
  Owner extends object,
>(
  getHost: () => {
    ownerOf(control: Control): Owner
    observe(owner: Owner, sync: () => void): () => void
    announce(owner: Owner): void
    listenForCancel(owner: Owner, cancel: () => void): () => void
  }
) {
  const moves = new WeakMap<Owner, Move<Control>>()

  return function useCardMove(
    control: Control | null,
    { value, onDrop, onDragChange }: CardMoveOptions
  ) {
    const host = getHost()
    const [move, setMove] = useState<Move<Control>>()
    const source = move?.source === control
    const action = source
      ? 'card.cancelMove'
      : move && onDrop
        ? 'card.dropHere'
        : 'card.move'
    const available = !!(value || (move && onDrop))

    useEffect(() => {
      if (!control) return
      const owner = host.ownerOf(control)
      const sync = () => setMove(moves.get(owner))
      sync()
      const stop = host.observe(owner, sync)
      return () => {
        stop()
        const current = moves.get(owner)
        if (current?.source === control) current.finish()
      }
    }, [control, host, value])

    function activate() {
      if (!control) return
      const owner = host.ownerOf(control)
      const current = moves.get(owner)
      if (current) {
        try {
          if (current.source !== control && onDrop) onDrop(current.value)
        } finally {
          current.finish()
        }
        if (current.source === control || onDrop) return
      }
      if (!value) return

      function finish() {
        if (moves.get(owner)?.source !== control) return
        moves.delete(owner)
        stop()
        host.announce(owner)
        onDragChange?.(false)
      }

      moves.set(owner, { source: control, value, finish })
      const stop = host.listenForCancel(owner, () => {
        finish()
        control.focus()
      })
      onDragChange?.(true)
      host.announce(owner)
    }

    return { source, action, available, activate } as const
  }
}
