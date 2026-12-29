import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'

const uiLabel = { family: 'System', size: 17, line: 22 } as const
const materialText = { family: 'sans-serif', size: 14 } as const

// The native host might not exist when a component module is first imported.
// Resolve the appearance at render time and inherit the app's fonts and sizes.
export function getBodyTextColor(): 'color' | `${string} dark:${string}` {
  const palette = getNativeCapabilities().modules.ThestralMaterialControls
  const light = palette?.systemColors?.(false)?.systemSecondaryLabel
  const dark = palette?.systemColors?.(true)?.systemSecondaryLabel
  return light && dark ? `${light} dark:${dark}` : 'color'
}

export const labelText = isAndroid
  ? ({
      fontFamily: materialText.family,
      fontSize: materialText.size,
      includeFontPadding: true,
      letterSpacing: 0,
    } as const)
  : ({
      get color() {
        return (
          require('../../../runtime/ports/native-host').PlatformColor?.('labelColor') ??
          'color'
        )
      },
      fontFamily: uiLabel.family,
      fontSize: uiLabel.size,
      lineHeight: uiLabel.line / uiLabel.size,
    } as const)
