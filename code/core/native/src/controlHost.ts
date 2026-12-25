import type { NativeControl } from '@thestralui/constants'
import type { ComponentType } from 'react'

export function controlHost<Props = any>(
  _name: NativeControl
): ComponentType<Props> | null {
  return null
}

export function selectTriggerHost<Props = any>(): ComponentType<Props> | null {
  return null
}
