import type { ComponentRef } from 'react'

type Page = NonNullable<ComponentRef<'span'>['ownerDocument']['defaultView']>
export function isWebAddress(value: string): boolean
export function resolveDocumentLink(href: string, base: string): InstanceType<Page['URL']>
export function documentRequest(): InstanceType<Page['AbortController']>
export function isDocumentHost(node: unknown): node is ComponentRef<'span'>
export function documentFrameSource(
  url: string,
  response: Awaited<ReturnType<Page['fetch']>>
): Promise<
  | {
      src: string
    }
  | {
      srcDoc: string
    }
>
