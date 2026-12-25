import { useState } from 'react'
import { Image as NativeImage, Text, View } from 'react-native'
import { Avatar, Image, TextArea } from 'thestralui'

const { uri } = NativeImage.resolveAssetSource(
  require('../../visual/native/avatar-mark.png')
)!
const srcSet = `${uri} 1x, ${uri} 2x`

// Native source decoding and numeric view setters run after the React render.
// Report a load only after each platform image has accepted its descriptors.
export function NativeHostPropsCase() {
  const [image, setImage] = useState(false)
  const [avatar, setAvatar] = useState(false)
  return (
    <View>
      <Image
        width={120}
        height={60}
        srcSet={srcSet}
        alt="Mark"
        onLoad={() => setImage(true)}
      />
      <Avatar size={64}>
        <Avatar.Image
          src={uri}
          srcSet={srcSet}
          alt="Avatar"
          onLoadingStatusChange={(status) => setAvatar(status === 'loaded')}
        />
      </Avatar>
      <TextArea native elevation="unset" defaultValue="Save" testID="editor-reset" />
      <Text testID="loaded-images">{image && avatar ? 'loaded' : 'loading'}</Text>
    </View>
  )
}
