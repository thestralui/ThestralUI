'use client'

import { useEffect, useState } from 'react'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { files } from '../../../runtime/ports/files'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { AttachmentIcon } from '../attachments/attachment-icon'
import { AttachmentControl, fileLimit, type PickedAsset } from '../attachments'
import { Image } from '../image/image.parts'
import { mediaKind } from './media-picker.model'
import type { MediaPickerProps } from './media-picker.types'

function Thumbnail({ asset, locale }: { asset: PickedAsset; locale?: string }) {
  const [url, setUrl] = useState<string>()
  const video = useLeafMessage('media.video', 'Video')
  const image = mediaKind(asset.kind, asset.mimeType) === 'image'
  const file = image && asset.source === 'web' ? asset.file : undefined
  useEffect(() => {
    if (file) return files?.preview(file, setUrl)
  }, [file])
  const src = asset.source === 'device' ? asset.uri : url
  const seconds = asset.durationMs == null ? null : Math.floor(asset.durationMs / 1000)
  const format = numberFormat(
    { minimumIntegerDigits: 2, useGrouping: false },
    locale ?? pageLanguage?.()
  )
  const caption = useControlTypography('footnote')
  return (
    <View
      position="relative"
      backgroundColor="color/10"
      alignItems="center"
      justifyContent="center"
      height={128}
      borderRadius={12}
      overflow="hidden"
    >
      {image ? (
        src ? (
          <Image
            src={src}
            alt=""
            accessible={false}
            objectFit="cover"
            width="100%"
            height="100%"
          />
        ) : null
      ) : (
        <>
          <AttachmentIcon name="video" />
          <View
            position="absolute"
            bottom={8}
            insetInlineEnd={8}
            borderRadius={6}
            backgroundColor="black/75"
            paddingHorizontal={6}
            paddingVertical={2}
          >
            <Text
              {...caption.text}
              color="white"
              direction={seconds === null ? undefined : 'ltr'}
            >
              {seconds === null
                ? video
                : format.format(Math.floor(seconds / 60)) +
                  ':' +
                  format.format(seconds % 60)}
            </Text>
          </View>
        </>
      )}
    </View>
  )
}

export function MediaPicker(props: MediaPickerProps) {
  const kind = props.kind ?? 'both'
  const types = kind === 'both' ? ['image/*', 'video/*'] : [kind + '/*']
  const limit = fileLimit(props.multiple, props.maxFiles)
  const choose = useLeafMessage('media.choose', 'Choose photos or videos')
  const replace = useLeafMessage('media.replace', 'Replace selection')
  return (
    <AttachmentControl
      settings={props}
      request={{ kind, limit }}
      types={types}
      accepts={(asset) => {
        const actual = mediaKind(asset.kind, asset.mimeType)
        return !!actual && (kind === 'both' || kind === actual)
      }}
      action={kind === 'both' ? choose : props.label}
      replace={replace}
      adapter="thestralui/media-picker/expo"
      preview={(asset) => <Thumbnail asset={asset} locale={props.locale} />}
    />
  )
}
