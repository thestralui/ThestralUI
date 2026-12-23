import { View, useThemeScheme } from '@thestralui/core'
import type { GlassBackdropProps } from './GlassBackdrop'
import { isAndroid } from '@thestralui/constants'
import { controlHost, nativeControlView } from '@thestralui/native'

const MaterialBackdrop = nativeControlView('GlassBackdrop')

export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  const scheme = useThemeScheme()
  if (isAndroid && !controlHost('GlassBackdrop')) return null
  return (
    <>
      {isAndroid ? (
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
