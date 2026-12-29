import type { GenericFonts, GetStyleState } from '../types/types'
import { getFontsForLanguage } from '../../../../core/src/typography/language'

export function getStyleFonts(
  state: GetStyleState & { flatLanguageFonts?: GenericFonts }
) {
  const language = state.context?.language
  return language
    ? (state.flatLanguageFonts ??= getFontsForLanguage(state.conf.fontsParsed, language))
    : state.conf.fontsParsed
}
