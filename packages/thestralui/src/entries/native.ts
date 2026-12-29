import { createElement, type ComponentProps } from 'react'
import { withStaticProperties } from '@thestralui/ui/styling/withStaticProperties'
import { Image as PlatformImage } from './image'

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
  getStyleStaticConfig,
  containsThemeRef,
  themeRefKey,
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

// In a browser-hosted native preview the image host forwards refs. Keep the
// same callable component and static image operations as a device build.
export const Image: typeof PlatformImage =
  process.env.THESTRALUI_TARGET === 'native'
    ? PlatformImage
    : withStaticProperties(function Image(props: ComponentProps<typeof PlatformImage>) {
        return createElement(PlatformImage, props)
      }, PlatformImage)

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

// A project loaded for web can also lower native files. Initializing this
// build's own style ports must not replace the project's active config.
import { getSplitStyles as splitStyles } from './styling'
import { installBindings } from '../setup/bindings'
import { normalizeNativeStyle } from '@thestralui/ui/runtime/ports/nativeStyleEngine'
export const getSplitStyles: typeof splitStyles = (...args) => {
  if (!normalizeNativeStyle) installBindings()
  return splitStyles(...args)
}
