// The same artwork sits behind the UIKit effects and public Glass panels.
import { PlatformColor, StyleSheet, Text, View } from 'react-native'

export const gradientColors = ['#155dfc', '#53eafd', '#ff8904', '#fb2c36']

export function Clock() {
  return (
    <Text
      style={{ position: 'absolute', color: 'white', fontSize: 76, fontWeight: '700' }}
    >
      09:41
    </Text>
  )
}

export function GlassArtwork() {
  return (
    <View
      style={{
        ...StyleSheet.absoluteFill,
        alignItems: 'center',
        justifyContent: 'center',
        experimental_backgroundImage: `linear-gradient(135deg, ${gradientColors.join(', ')})`,
      }}
    >
      <Clock />
    </View>
  )
}

export function GlassCaption({ title }: { title: string }) {
  return (
    <Text style={{ fontSize: 14, fontWeight: '600', color: PlatformColor('labelColor') }}>
      {title}
    </Text>
  )
}
