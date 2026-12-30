export function nativeFontFamily(stack: string, isAndroid: boolean) {
  const list = stack.trimStart()
  const quote = list[0] === '"' || list[0] === "'" ? list[0] : ''
  const end = quote || ','
  let family = ''
  for (let i = quote ? 1 : 0; i < list.length; i++) {
    if (list[i] === end) break
    // Escaped punctuation is part of the registered font name.
    if (list[i] === '\\' && i + 1 < list.length) i++
    family += list[i]
  }
  if (!quote) family = family.trimEnd()
  switch (family.toLowerCase()) {
    case 'system':
    case '-apple-system':
    case 'blinkmacsystemfont':
    case 'system-ui':
    case 'ui-sans-serif':
    case 'sans-serif':
      return isAndroid ? 'sans-serif' : 'System'
    default:
      return family
  }
}
