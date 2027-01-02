'use client'

import { Transport } from './transport'
import type { PlayerProps } from './transport.types'

export type AudioPlayerProps = PlayerProps
export function AudioPlayer(props: AudioPlayerProps) {
  return <Transport settings={props} />
}
