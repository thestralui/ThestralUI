import 'thestralui'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  type Font,
  type FontSizeTokens,
  type FontStyleTokens,
  type SizingEnv,
} from 'thestralui/styling'

// This consumer checks the built declarations. Keep its app registration
// separate from the fixture project that tests unregistered sizing.
const defaults = getDefaultThestralUIConfig()
const config = createThestralUI({
  ...defaults,
  settings: { ...defaults.settings, defaultFont: 'body' as const },
})

type LocalConfig = typeof config
declare module 'thestralui' {
  interface ThestralUICustomConfig extends LocalConfig {}
}

type Assert<T extends true> = T
type SizeNames = keyof Font['size']
type ExpectedNames = keyof typeof defaults.fonts.body.size
type ActiveFont = NonNullable<SizingEnv['font']>

export type RegisteredFontChecks = [
  Assert<SizeNames extends ExpectedNames ? true : false>,
  Assert<ExpectedNames extends SizeNames ? true : false>,
  Assert<'base' extends SizeNames ? true : false>,
  Assert<'missingName' extends SizeNames ? false : true>,
  Assert<'base' extends FontSizeTokens ? true : false>,
  Assert<'missingName' extends FontSizeTokens ? false : true>,
  Assert<'italic' extends FontStyleTokens ? true : false>,
  Assert<'missingStyle' extends FontStyleTokens ? false : true>,
  Assert<ActiveFont extends Font ? true : false>,
  Assert<Font extends ActiveFont ? true : false>,
  Assert<'missingName' extends keyof ActiveFont['size'] ? false : true>,
]
