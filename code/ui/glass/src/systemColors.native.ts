import { PlatformColor } from 'react-native'
import { getNativeCapabilities, nativeControlFailure } from '@thestralui/constants'

const iosColors = () => ({
  systemLabel: PlatformColor('labelColor'),
  systemSecondaryLabel: PlatformColor('secondaryLabelColor'),
  systemSurface: PlatformColor('systemBackgroundColor'),
  systemSecondarySurface: PlatformColor('secondarySystemBackgroundColor'),
  systemSeparator: PlatformColor('separatorColor'),
  systemLink: PlatformColor('linkColor'),
})

export function systemColorTokens(scheme: 'light' | 'dark') {
  const { platform, modules } = getNativeCapabilities()
  if (platform === 'ios') return iosColors()
  const colors = modules.ThestralMaterialControls?.systemColors?.(scheme === 'dark')
  if (colors) return colors as Record<keyof ReturnType<typeof iosColors>, string>
  nativeControlFailure(
    'SystemColors',
    'Missing native module ThestralMaterialControls.systemColors. Link it and rebuild the app.'
  )
  return {} as Partial<ReturnType<typeof iosColors>>
}
