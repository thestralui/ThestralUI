import { systemColorPalettes } from './systemColorPalette'

export function systemColorTokens(scheme: 'light' | 'dark') {
  return systemColorPalettes[scheme]
}
