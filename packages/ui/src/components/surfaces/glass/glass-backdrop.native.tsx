import { View } from '../../../styling/types/native-view'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import type { GlassBackdropProps } from './glass-backdrop'
import { isAndroid } from '../../../runtime/environment'
import { controlHost, nativeControlView } from '../../../styling/ports/native-controls'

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
