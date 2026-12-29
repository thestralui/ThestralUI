import type { ComponentRef } from 'react'

export function documentFrameSource(
  url: string,
  response: Awaited<
    ReturnType<NonNullable<ComponentRef<'span'>['ownerDocument']['defaultView']>['fetch']>
  >
): Promise<
  | {
      src: string
    }
  | {
      srcDoc: string
    }
>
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
