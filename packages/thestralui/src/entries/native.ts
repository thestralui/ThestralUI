export * from './index'
export * from '../setup/native/index'

export { setupBurnt } from '../setup/integrations/burnt'

export { setupOnePortal } from '../setup/integrations/one-portal'

export { setupSafeArea } from '../setup/integrations/safe-area'

export { setupZeego } from '../setup/integrations/zeego'

export { setupTeleport } from '../setup/integrations/teleport'

export { setupExpoUIMenu } from '../setup/integrations/expo-ui-menu'

// The compiler can evaluate native descriptors without resolving a native peer.
// Choose the vocabulary by target even when Node also evaluates the web entry.
import { createStyleProperties } from '@thestralui/core/style/vocabulary/properties'
export {
  mergeProps,
  installThestralUIConfig,
  getVariableValue,
  createThestralUI,
} from './styling'
export const isWeb = false
export const { validStyles, stylePropsView, stylePropsText, stylePropsAll } =
  /* @__PURE__ */ createStyleProperties(
    false,
    process.env.THESTRALUI_CSS_GRID === '1',
    false
  )

import { createComponent } from '@thestralui/ui/styling/createComponent'
import { viewStaticConfig } from '@thestralui/ui/styling/viewStaticConfig'
import { textStaticConfig } from '@thestralui/ui/styling/textStaticConfig'
import { View as PlatformView, Text as PlatformText } from './styling'

export const View =
  process.env.THESTRALUI_TARGET === 'native'
    ? PlatformView
    : (createComponent({
        ...viewStaticConfig,
        displayName: 'View',
        validStyles,
      }) as typeof PlatformView)
export const Text =
  process.env.THESTRALUI_TARGET === 'native'
    ? PlatformText
    : (createComponent({
        ...textStaticConfig,
        displayName: 'Text',
        validStyles: { ...validStyles, ...stylePropsText },
      }) as typeof PlatformText)
