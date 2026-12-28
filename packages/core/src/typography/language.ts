// built per call: insertFont adds variants to the same fonts object, and a
// language without a variant for a font keeps that font
export function getFontsForLanguage<Font, Locale>(
  fonts: Record<string, Font>,
  language: Partial<Record<string, Locale>>
) {
  const next = { ...fonts }
  for (const name in language) {
    const lang = language[name]
    if (lang !== 'default') next[name] = fonts[`${name}_${lang}`] ?? fonts[name]
  }
  return next
}
