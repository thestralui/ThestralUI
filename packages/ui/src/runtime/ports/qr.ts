import type { QREncoder } from '@thestralui/contracts/rendering/qr'

export let encodeQR: QREncoder
export function bindQR(encode: QREncoder) {
  encodeQR = encode
}
