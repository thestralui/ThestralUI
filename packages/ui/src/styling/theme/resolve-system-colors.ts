import { systemColorPalettes } from './system-colors'

export function systemColorTokens(scheme: 'light' | 'dark') {
  return systemColorPalettes[scheme]
}
