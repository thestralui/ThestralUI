import type { ComponentRef } from 'react'

export let documentDirection: (
  page?: ComponentRef<'span'>['ownerDocument'] | undefined
) => 'rtl' | 'ltr'

export let elementDirection: (node: unknown) => 'ltr' | 'rtl' | undefined

export function bindDirection(host: {
  documentDirection: typeof documentDirection
  elementDirection: typeof elementDirection
}) {
  ;({ documentDirection, elementDirection } = host)
}
