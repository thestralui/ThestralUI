import { View } from 'thestralui'

export function StylePlatform() {
  return (
    <>
      <View
        id="style-platform"
        overflowY="web:scroll"
        my="web:10px"
        bg="web:red"
        height={48}
      />
      <View
        id="style-platform-hover"
        bg="blue hover:yellow web:hover:green"
        width={96}
        height={48}
      />
    </>
  )
}
