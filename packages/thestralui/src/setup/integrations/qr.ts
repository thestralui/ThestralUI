import { encodeQR } from '@thestralui/uqr'
import { bindQR } from '@thestralui/ui/runtime/ports/qr'

bindQR(encodeQR)
