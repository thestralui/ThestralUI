import type { ComponentRef, KeyboardEvent } from 'react'

export const cardMoveHost: {
  ownerOf: (control: ComponentRef<'span'>) => ComponentRef<'span'>['ownerDocument']
  observe(doc: ComponentRef<'span'>['ownerDocument'], sync: () => void): () => void
  announce(doc: ComponentRef<'span'>['ownerDocument']): void
  listenForCancel(
    doc: ComponentRef<'span'>['ownerDocument'],
    cancel: () => void
  ): () => void
}
export function observeCommands(
  dispatch: (key: string, event: KeyboardEvent['nativeEvent']) => void
): () => void
