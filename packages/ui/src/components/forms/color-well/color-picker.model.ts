export function opaqueHex(text: string) {
  return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : ''
}
export function channel(hex: string, index: number) {
  const offset = 1 + index * 2
  return Number.parseInt(hex.slice(offset, offset + 2), 16)
}
export function replaceChannel(hex: string, index: number, n: number) {
  const offset = 1 + index * 2
  const byte = Math.min(255, Math.max(0, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
  return hex.slice(0, offset) + byte + hex.slice(offset + 2)
}
