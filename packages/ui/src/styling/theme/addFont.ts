import { fontRules } from '../../../../core/src/typography/fontRules'
import { insertFontStyle } from '../../runtime/ports/insertFontStyle'
import { isWeb } from '../../runtime/environment'
import { getConfig } from '../public'
import { createVariables, parseFont, registerFontVariables } from '../compiled/fonts'
import type { CreateThestralUIProps } from '../public'

type FontDefinition = NonNullable<CreateThestralUIProps['fonts']>[string]

export function addFont(props: {
  fontFamilyName: string
  fontFamily: FontDefinition
  insertCSS?: boolean
  update?: boolean
}) {
  const config = getConfig()
  const { fontFamilyName: fontFamilyNameIn, fontFamily: fontFamilyIn } = props

  if (process.env.NODE_ENV === 'development') {
    if (!config) {
      throw new Error('No config')
    }
    const fontFamily = config.fonts[fontFamilyNameIn]
    if (!props.update && fontFamily) {
      return { fontFamily }
    }
  }

  config.fonts[fontFamilyNameIn] = fontFamilyIn

  const sep =
    process.env.NODE_ENV === 'development'
      ? String(('cssStyleSeparator' in config && config.cssStyleSeparator) || ' ')
      : ''
  if (isWeb) {
    const fontFamilyToken: FontDefinition = createVariables(fontFamilyIn, 'f', true)
    const parsedFontFamily = parseFont(fontFamilyToken)
    const fontFamilyNameParsed = fontFamilyNameIn
    config.fontsParsed[fontFamilyNameParsed] = parsedFontFamily

    if (props.insertCSS) {
      // Only the first underscore separates a font key from its locale.
      const [ff_name, ff_language] = fontFamilyNameParsed.split(/_(.*)/, 2)
      const fontVars: string[] = registerFontVariables(parsedFontFamily)
      const fontDeclaration = {
        [fontFamilyNameIn]: {
          name: ff_name,
          declarations: fontVars,
          language: ff_language,
        },
      }

      const cssRuleSets = fontRules(ff_name, ff_language, fontVars, sep)
      const id = `t_font_style_${fontFamilyNameIn}`
      insertFontStyle(id, cssRuleSets)
      return {
        fontFamilyToken,
        fontDeclaration,
      }
    }
  }
}
