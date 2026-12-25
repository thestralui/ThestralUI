import { getNativeCapabilities, isAndroid } from '@thestralui/web'

const uiLabel = { family: 'System', size: 17, line: 22 } as const
const materialText = { family: 'sans-serif', size: 14 } as const

// The native host might not exist when a component module is first imported.
// Resolve the appearance at render time and inherit the app's fonts and sizes.
export function getBodyTextColor(dark: boolean): string {
  const palette = getNativeCapabilities().modules.ThestralMaterialControls
  return palette?.systemColors?.(dark)?.systemSecondaryLabel ?? 'color'
}

export const labelText = isAndroid
  ? ({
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
