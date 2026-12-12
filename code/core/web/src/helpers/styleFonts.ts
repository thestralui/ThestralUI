import type { GenericFonts, GetStyleState, LanguageContextType } from '../types'

// built per call: insertFont adds variants to the same fonts object, and a
// language without a variant for a font keeps that font
function getFontsForLanguage(fonts: GenericFonts, language: LanguageContextType) {
  const next = { ...fonts }
  for (const name in language) {
    const lang = language[name]
    if (lang !== 'default') next[name] = fonts[`${name}_${lang}`] ?? fonts[name]
  }
  return next
}

export function getStyleFonts(
  state: GetStyleState & { flatLanguageFonts?: GenericFonts }
) {
  const language = state.context?.language
  return language
    ? (state.flatLanguageFonts ??= getFontsForLanguage(state.conf.fontsParsed, language))
    : state.conf.fontsParsed
}
