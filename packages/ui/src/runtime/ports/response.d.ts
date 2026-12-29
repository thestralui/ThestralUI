import type { ComponentRef } from 'react'

export function needsDocumentRequest(
  container: Pick<ComponentRef<'div'>, 'ownerDocument'>,
  url: string
): boolean
export function hasDocumentError(doc: ComponentRef<'iframe'>['contentDocument']): boolean
export function followDocumentLinks(
  element: ComponentRef<'iframe'>,
  doc: NonNullable<ComponentRef<'iframe'>['contentDocument']>,
  visit: (href: string) => void
): () => void
