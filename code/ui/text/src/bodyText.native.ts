import { getNativeCapabilities, isAndroid } from '@thestralui/web'

const uiLabel = { family: 'System', size: 17, line: 22 } as const
const materialText = { family: 'sans-serif', size: 14 } as const

function materialInk() {
  const palette = getNativeCapabilities().modules.ThestralMaterialControls
  const light = palette?.systemColors?.(false)?.systemSecondaryLabel
  const dark = palette?.systemColors?.(true)?.systemSecondaryLabel
  return light && dark ? `${light} dark:${dark}` : 'color'
}

// Text inherits the app's font family and metrics, including per-language
// overrides. A standalone caption has its own platform label appearance.
export const bodyText = { color: isAndroid ? materialInk() : 'color' }
export const labelText = isAndroid
  ? ({
      ...bodyText,
      fontFamily: materialText.family,
      fontSize: materialText.size,
      includeFontPadding: true,
      letterSpacing: 0,
    } as const)
  : ({
      color: require('react-native').PlatformColor?.('labelColor') ?? 'color',
      fontFamily: uiLabel.family,
      fontSize: uiLabel.size,
      lineHeight: uiLabel.line / uiLabel.size,
    } as const)
