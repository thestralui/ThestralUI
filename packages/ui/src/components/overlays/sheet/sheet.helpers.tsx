export function resisted(y: number, minY: number) {
  return y >= minY ? y : minY - Math.sqrt(minY - y) * 2
}
