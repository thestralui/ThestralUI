'use client'

import { VideoPlayer as Root } from '@thestralui/ui/components/media/player/video-player'
import { withTransport } from '../setup/integrations/transport'

export const VideoPlayer: typeof Root = /* @__PURE__ */ withTransport(Root)
export type * from '@thestralui/ui/components/media/player/video-player'
export type * from '@thestralui/ui/components/media/player/index'
