'use client'

import { View } from '../../../styling/types/native-view'
import { AspectRatio } from '../../layout/aspect-ratio/aspect-ratio.parts'
import { Image } from '../image/image.parts'
import { Transport } from './transport'
import type { PlayerProps } from './transport.types'

export type VideoPlayerProps = PlayerProps & { poster?: string; aspectRatio?: number }
export function VideoPlayer(props: VideoPlayerProps) {
  return (
    <Transport
      settings={props}
      video={(engine, showPoster) => (
        <AspectRatio
          ratio={props.aspectRatio ?? 16 / 9}
          backgroundColor="#000"
          borderRadius={12}
        >
          {engine}
          {props.poster && showPoster && (
            <View position="absolute" inset={0} pointerEvents="none">
              <Image
                src={props.poster}
                alt=""
                accessible={false}
                objectFit="contain"
                width="100%"
                height="100%"
              />
            </View>
          )}
        </AspectRatio>
      )}
    />
  )
}
