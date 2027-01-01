// Validate the entire replacement, including any text after the cursor. Truncating
// a long paste could silently submit a different but well-formed code.
export function decodeCode(
  text: string,
  length: number,
  letters: boolean,
  digit: (char: string) => string | undefined,
  offset = text.length
) {
  let value = ''
  let caret = 0
  let source = 0
  for (const char of text) {
    source += char.length
    if (/^[\s-]$/.test(char)) continue
    const decoded =
      digit(char) ?? (letters && /^[a-zA-Z]$/.test(char) ? char.toUpperCase() : undefined)
    if (decoded == null || value.length >= length) return null
    value += decoded
    if (source <= offset) caret++
  }
  return { value, caret }
}
