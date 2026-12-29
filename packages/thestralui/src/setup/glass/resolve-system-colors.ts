import { systemColorPalettes } from '@thestralui/ui/styling/theme/system-colors'

export function systemColorTokens(scheme: 'light' | 'dark') {
  return systemColorPalettes[scheme]
}
