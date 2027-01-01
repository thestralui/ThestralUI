// Count UTF-8 bytes without allocating a second copy of a potentially large input.
export function fitsInput(value: string) {
  let bytes = 0
  for (const char of value) {
    const point = char.codePointAt(0)!
    bytes += point < 128 ? 1 : point < 2048 ? 2 : point < 65536 ? 3 : 4
    if (bytes > 4096) return false
  }
  return true
}

export function horizontalRuns(rows: readonly (readonly boolean[])[]) {
  let path = ''
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x++]) continue
      const start = x - 1
      while (row[x]) x++
      path += 'M' + start + ' ' + y + 'h' + (x - start) + 'v1H' + start + 'z'
    }
  })
  return path
}
