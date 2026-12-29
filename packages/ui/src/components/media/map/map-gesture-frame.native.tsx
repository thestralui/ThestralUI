import { mapGestures } from '../../../runtime/ports/map-gestures'
import { openLink } from '../../../runtime/ports/links'
import { useMemo, type ReactNode } from 'react'
import { isAndroid } from '../../../runtime/environment'
import { View } from '../../../styling/types/native-view'
import { minimumControlSize } from '../../overlays/presentation/presentation-metrics'
import { Linking, PanResponder } from '../../../styling/ports/native-host'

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
