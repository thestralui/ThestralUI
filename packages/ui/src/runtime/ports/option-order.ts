import type { ComponentRef } from 'react'

export let hasOrder: (
  node: unknown
) => node is ReturnType<ComponentRef<'span'>['getRootNode']>

export let compareOrder: (aNode: unknown, bNode: unknown) => 0 | 1 | -1

export function bindOptionOrder(host: {
  hasOrder: typeof hasOrder
  compareOrder: typeof compareOrder
}) {
  ;({ hasOrder, compareOrder } = host)
}
