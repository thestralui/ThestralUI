import { mapGestures } from './mapGestures'
import { openLink } from './nativeLinks'
import { useMemo, type ReactNode } from 'react'
import { isAndroid, View } from '@thestralui/core'
import { minimumControlSize } from './presentationMetrics'
import { Linking, PanResponder } from 'react-native'

type GestureProps = {
  label: string
  pan: (dx: number, dy: number) => void
  zoom: (step: number) => void
}
export function MapGestureFrame({ label, pan, zoom }: GestureProps) {
  const responder = useMemo(
    () => PanResponder.create(mapGestures(pan, zoom)),
    [pan, zoom]
  )
  return (
    <View
      position="absolute"
      inset={0}
      accessibilityLabel={label}
      {...responder.panHandlers}
    />
  )
}

export function MapCredit({ children, href }: { children: ReactNode; href: string }) {
  return (
    <View
      role="link"
      minWidth={isAndroid ? minimumControlSize : undefined}
      minHeight={isAndroid ? minimumControlSize : undefined}
      justifyContent="center"
      maxWidth="100%"
      onPress={() => void openLink(Linking, href)}
    >
      {children}
    </View>
  )
}
