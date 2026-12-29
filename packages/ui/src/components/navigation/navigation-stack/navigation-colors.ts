import { normalizeColor } from '../../../../../core/src/style/to-css/normalizeColor'
import { Platform } from './navigation-primitives'

export function secondaryNavigationInk(colors: { text: string; inactive: string }) {
  // Material destinations and field hints sit on focused and pressed state layers.
  return Platform.OS === 'android'
    ? (normalizeColor(colors.text, 0.78) ?? colors.text)
    : colors.inactive
}
