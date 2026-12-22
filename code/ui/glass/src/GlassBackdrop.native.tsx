import { View, useThemeScheme } from '@thestralui/core'
import type { GlassBackdropProps } from './GlassBackdrop'
import { getNativeCapabilities } from '@thestralui/constants'
import { controlHost } from '@thestralui/native'

const android = getNativeCapabilities().platform === 'android'
const MaterialBackdrop = android ? controlHost('GlassBackdrop') : null

export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  const scheme = useThemeScheme()
  if (android && !MaterialBackdrop) return null
  return (
    <>
      {MaterialBackdrop ? (
        <MaterialBackdrop dark={scheme === 'dark'} style={{ flex: 1 }}>
          {content}
        </MaterialBackdrop>
      ) : (
        <View flex={1}>{content}</View>
      )}
      {children}
    </>
  )
}
