import type { ComponentRef } from 'react'

export let canFocusTrigger: (el: ComponentRef<'span'>) => boolean

export function bindTrigger(host: { canFocusTrigger: typeof canFocusTrigger }) {
  ;({ canFocusTrigger } = host)
}
