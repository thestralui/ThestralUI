import type { ComponentRef } from 'react'

export const frameAttributes: {
  readonly className: 't-document-view'
  readonly sandbox: 'allow-same-origin'
  readonly referrerPolicy: 'no-referrer'
}
export const frameStyle: string
export function observeFrameFocus(frame: ComponentRef<'iframe'>): () => void
export function scrollToAnchor(
  doc: NonNullable<ComponentRef<'iframe'>['contentDocument']>,
  url: string
): void
