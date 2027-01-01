import type { ComponentType } from 'react'
import type { Frames } from '@thestralui/contracts/environment/frames'
import type { EngineProps } from '@thestralui/contracts/rendering/transport'

type Transport = Pick<Frames, 'isVisible' | 'subscribeVisibility'> & {
  audio?: ComponentType<EngineProps>
  video?: ComponentType<EngineProps>
}

export let transport: Transport
export function bindTransport(host: Transport) {
  transport = host
}
