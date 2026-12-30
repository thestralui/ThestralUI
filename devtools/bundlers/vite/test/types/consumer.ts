import { thestraluiPlugin } from '@thestralui/vite-plugin'
import type { PluginOption } from 'vite'
import { createThestralUI, type CreateThestralUIProps } from 'thestralui/styling'
import type { OpaqueColorValue } from '@thestralui/ui/styling/types/native/legacy'
import type { NativeColorValue } from '@thestralui/ui/styling/types/native/index'

declare const nativeColor: OpaqueColorValue
declare const modernNativeColor: NativeColorValue
const themes = {
  light: { color: nativeColor, background: 'white', modern: modernNativeColor },
  dark: { color: nativeColor, background: 'black' },
} satisfies NonNullable<CreateThestralUIProps['themes']>
const nativeConfig = createThestralUI({ themes })
const inferredColor: OpaqueColorValue = nativeConfig.themes.light.color.val
const inferredModernColor: NativeColorValue = nativeConfig.themes.light.modern.val
// Opaque native colors do not admit arbitrary objects.
type MustBeFalse<T extends false> = T
export type RejectEmptyColor = MustBeFalse<
  { themes: { light: { color: {} } } } extends CreateThestralUIProps ? true : false
>

void inferredColor
void inferredModernColor

const plugin: PluginOption = thestraluiPlugin({
  components: ['@fixture/components/static'],
  disableExtraction: true,
})

void plugin
