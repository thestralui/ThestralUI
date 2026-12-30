import { Appearance } from '@thestralui/native/rendering/primitives.native'

export function doesRootSchemeMatchSystem(scheme: 'light' | 'dark' | undefined) {
  // only used on native for now
  return scheme === Appearance.getColorScheme()
}
