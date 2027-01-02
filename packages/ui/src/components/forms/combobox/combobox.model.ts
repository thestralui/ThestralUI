export type Suggestion = {
  value: string
  label: string
  disabled?: boolean
  testID?: string
  keywords?: readonly string[]
}

export function suggestionIndex(options: readonly Suggestion[], strict = true) {
  const optionsById = new Map<string, Suggestion>()
  for (const option of options) {
    if (!option.value || optionsById.has(option.value)) {
      if (strict)
        throw new Error('Combobox needs unique nonempty values: ' + option.value)
      continue
    }
    optionsById.set(option.value, option)
  }
  return optionsById
}

export function filterSuggestions(
  options: Map<string, Suggestion>,
  query: string,
  locale?: string
) {
  function fold(value: string) {
    const text = value.normalize('NFKC')
    try {
      return text.toLocaleLowerCase(locale)
    } catch {
      return text.toLowerCase()
    }
  }
  const term = fold(query.trim())
  const contains = (s: string) => fold(s).includes(term)
  return Array.from(options.values())
    .filter((item) => !term || contains(item.label) || item.keywords?.some(contains))
    .map((item) => ({ ...item, id: item.value }))
}
