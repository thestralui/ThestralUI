/**
 * Every `${...}` hole replaced by one opaque word, so a printed program can be
 * re-parsed as a program. Brace matching, not a regex: an interpolated expression
 * can hold braces of its own (`${`accent${n}`}`).
 */
export function sanitize(text: string): string {
  let result = ''
  for (let index = 0; index < text.length; index++) {
    if (text[index] !== '$' || text[index + 1] !== '{') {
      result += text[index]
      continue
    }
    let depth = 0
    let end = index + 1
    for (; end < text.length; end++) {
      if (text[end] === '{') depth++
      else if (text[end] === '}' && --depth === 0) break
    }
    result += 'zz'
    index = end
  }
  return result
}
