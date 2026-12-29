export function fontRules(
  name: string,
  language: string | undefined,
  declarations: string[],
  sep: string
) {
  const locale = language ?? 'default'
  const selector = `.font_${name}`
  const base =
    locale === 'default'
      ? `:root ${selector} {${sep}${declarations.join(`;${sep}`)}${sep}}`
      : ''
  return `${base}@scope (.t_lang-${name}-${locale}) { :scope ${selector} {${declarations.join(';')}} }`
}
