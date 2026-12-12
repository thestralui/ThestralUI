import { Platform, PlatformColor } from 'react-native'
import { systemColorPalettes } from './systemColorPalette'

const iosColors = () => ({
  systemLabel: PlatformColor('labelColor'),
  systemSecondaryLabel: PlatformColor('secondaryLabelColor'),
  systemSurface: PlatformColor('systemBackgroundColor'),
  systemSecondarySurface: PlatformColor('secondarySystemBackgroundColor'),
  systemSeparator: PlatformColor('separatorColor'),
  systemLink: PlatformColor('linkColor'),
})

export function systemColorTokens(scheme: 'light' | 'dark') {
  return Platform.OS === 'ios' ? iosColors() : systemColorPalettes[scheme]
}
