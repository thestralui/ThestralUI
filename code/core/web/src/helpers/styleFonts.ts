import type { GenericFonts, GetStyleState } from '../types'
import { getFontsForLanguage } from './fontLanguage'

export function getStyleFonts(
  state: GetStyleState & { flatLanguageFonts?: GenericFonts }
) {
  const language = state.context?.language
  return language
    ? (state.flatLanguageFonts ??= getFontsForLanguage(state.conf.fontsParsed, language))
    : state.conf.fontsParsed
}
