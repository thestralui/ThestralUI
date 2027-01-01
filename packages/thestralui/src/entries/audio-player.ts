'use client'

import { AudioPlayer as Root } from '@thestralui/ui/components/media/player/audio-player'
import { withTransport } from '../setup/integrations/transport'

export const AudioPlayer: typeof Root = /* @__PURE__ */ withTransport(Root)
export type * from '@thestralui/ui/components/media/player/audio-player'
export type * from '@thestralui/ui/components/media/player/index'
