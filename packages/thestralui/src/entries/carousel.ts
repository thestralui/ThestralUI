'use client'

import { Carousel as Root } from '@thestralui/ui/components/navigation/carousel/index'
import { withPaging } from '../setup/integrations/carousel'

export const Carousel: typeof Root = /* @__PURE__ */ withPaging(Root)
export type * from '@thestralui/ui/components/navigation/carousel/index'
