function hashChar(hash: number, char: string): number {
  return (Math.imul(31, hash) + char.charCodeAt(0)) | 0
}

function isValidCssCharCode(code: number): boolean {
  return (
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 95 || // _
    code === 45 || // -
    (code >= 48 && code <= 57) // 0-9
  )
}

export function simpleHash(input: string, hashMin: number | 'strict' = 10): string {
  let str = input

  // remove var()
  if (str[0] === 'v' && str.startsWith('var(')) {
    str = str.slice(6, str.length - 1)
  }

  let hash = 0
  let valids = ''
  let added = 0
  const len = str.length

  for (let i = 0; i < len; i++) {
    if (hashMin !== 'strict' && added <= hashMin) {
      const char = str.charCodeAt(i)
      if (char === 46) {
        valids += '--'
        continue
      }
      if (isValidCssCharCode(char)) {
        added++
        valids += str[i]
        continue
      }
    }
    hash = hashChar(hash, str[i])
  }

  return valids + (hash ? Math.abs(hash) : '')
}
