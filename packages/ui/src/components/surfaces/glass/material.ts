import { Children } from 'react'
import { mergeProps } from '../../../styling/mergeProps'
import type { GlassProps } from './glass.types'

// Keep the regular material's veil consistent across web and native blur surfaces.
export const defaultTint = {
  regular: 'rgba(255,255,255,0.6)',
  regularDark: 'rgba(0,0,0,0.6)',
  clear: 'rgba(255,255,255,0.25)',
} as const

const pressFeedback = {
  opacity: 'hover:0.92 press:0.8',
  outlineColor: 'focus-visible:outline-color',
  outlineStyle: 'focus-visible:solid',
  outlineWidth: 'focus-visible:2px',
} as const

export function withPressFeedback(props: GlassProps, enabled?: boolean) {
  return enabled ? mergeProps(pressFeedback, props) : props
}

export function hasGlassAction(
  { onPress, onPressIn, onPressOut, onLongPress, onClick }: GlassProps,
  children: GlassProps['children']
) {
  return (
    !!(
      onPress ||
      onLongPress ||
      onPressIn ||
      onPressOut ||
      (process.env.THESTRALUI_TARGET === 'web' && onClick)
    ) && Children.toArray(children).length > 0
  )
}

export function isGlassEnabled(props: GlassProps) {
  return !(
    props.disabled ||
    props['aria-disabled'] ||
    props.accessibilityState?.disabled ||
    props.passThrough
  )
}
