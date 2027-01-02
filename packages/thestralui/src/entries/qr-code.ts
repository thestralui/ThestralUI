'use client'

import { QRCode as Root } from '@thestralui/ui/components/media/qr-code/index'
import { withQR } from '../setup/integrations/qr'

export const QRCode: typeof Root = /* @__PURE__ */ withQR(Root)
export type * from '@thestralui/ui/components/media/qr-code/index'
