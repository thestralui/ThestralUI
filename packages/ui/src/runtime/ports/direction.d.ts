import type { ComponentRef } from 'react'

export function documentDirection(
  page?: ComponentRef<'span'>['ownerDocument'] | undefined
): 'rtl' | 'ltr'
export function elementDirection(node: unknown): 'ltr' | 'rtl' | undefined
