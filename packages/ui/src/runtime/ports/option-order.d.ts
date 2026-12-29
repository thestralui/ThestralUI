import type { ComponentRef } from 'react'

export function hasOrder(
  node: unknown
): node is ReturnType<ComponentRef<'span'>['getRootNode']>
export function compareOrder(aNode: unknown, bNode: unknown): 0 | 1 | -1
