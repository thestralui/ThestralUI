'use client'

import { Text, View } from '../../../styling/types/native-view'
import { Spinner } from '../../feedback/spinner/spinner.parts'
import { AspectRatio } from '../../layout/aspect-ratio/aspect-ratio.parts'
import { Image } from '../image/image.parts'
import { Transport } from './transport'
import type { PlayerProps } from './transport.types'

export type VideoPlayerProps = PlayerProps & { poster?: string; aspectRatio?: number }
export function VideoPlayer(props: VideoPlayerProps) {
  return (
    <Transport
      settings={props}
      video={(engine, showPoster, waiting, caption) => (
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
          {caption && (
            <View
              position="absolute"
              bottom={8}
              left={8}
              right={8}
              alignItems="center"
              pointerEvents="none"
            >
              <Text backgroundColor="#000c" color="#fff" padding={4} textAlign="center">
                {caption}
              </Text>
            </View>
          )}
          {waiting && (
            <View
              position="absolute"
              inset={0}
              backgroundColor="#0006"
              pointerEvents="none"
              aria-busy
              alignItems="center"
              justifyContent="center"
            >
              <Spinner color="#fff" size="large" />
            </View>
          )}
        </AspectRatio>
      )}
    />
  )
}
