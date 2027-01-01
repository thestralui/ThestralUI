'use client'

import { Carousel as Root } from '@thestralui/ui/components/navigation/carousel/index'
import { setupSnap } from '../setup/integrations/wheel'

export const Carousel: typeof Root = /* @__PURE__ */ (() => {
  setupSnap()
  return Root
})()
export type * from '@thestralui/ui/components/navigation/carousel/index'
