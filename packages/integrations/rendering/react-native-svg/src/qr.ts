import { encode } from 'uqr'

export function encodeQR(value: string, ecc: 'L' | 'M' | 'Q' | 'H') {
  const { size, data } = encode(value, { ecc, border: 4, boostEcc: false })
  return { size, data }
}
