import type { ComponentRef } from 'react'

export function retainGuards(
  current: () => object | undefined,
  marker?: ComponentRef<'template'>
): (() => void) | undefined
