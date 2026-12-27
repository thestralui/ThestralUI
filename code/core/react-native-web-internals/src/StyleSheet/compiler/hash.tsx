// MurmurHash2 by Austin Appleby, adapted from Gary Court's implementation
// used by react-native-web. Use UTF-8 so non-ASCII names that share a low
// byte stay distinct, while preserving RNW's ASCII identifiers.
const encoder = new TextEncoder()
const multiplier = 0x5bd1e995

export function hash(input: string): string {
  const bytes = encoder.encode(input)
  const words = new DataView(bytes.buffer)
  let result = 1 ^ bytes.length
  let i = 0

  for (; i + 4 <= bytes.length; i += 4) {
    const block = Math.imul(words.getUint32(i, true), multiplier)
    result = Math.imul(result, multiplier) ^ Math.imul(block ^ (block >>> 24), multiplier)
  }

  if (i < bytes.length) {
    let tail = 0
    for (let j = bytes.length - 1; j >= i; j--) tail = (tail << 8) | bytes[j]
    result = Math.imul(result ^ tail, multiplier)
  }

  result = Math.imul(result ^ (result >>> 13), multiplier)
  return ((result ^ (result >>> 15)) >>> 0).toString(36)
}

export default hash
