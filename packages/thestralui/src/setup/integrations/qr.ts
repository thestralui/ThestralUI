import { encodeQR } from '@thestralui/uqr'
import { bindQR } from '@thestralui/ui/runtime/ports/qr'

export function withQR<T>(component: T): T {
  bindQR(encodeQR)
  return component
}
