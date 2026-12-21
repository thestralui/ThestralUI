import { useMemo, type ReactNode } from 'react'
import { isAndroid, View } from '@thestralui/core'
import { minimumControlSize } from './presentationMetrics'
import { Linking, PanResponder } from 'react-native'

type GestureProps = {
  label: string
  pan: (dx: number, dy: number) => void
  zoom: (step: number) => void
}
function createMapResponder(pan: GestureProps['pan'], zoom: GestureProps['zoom']) {
  const state = { x: 0, y: 0, distance: 0 }
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      state.x = 0
      state.y = 0
      state.distance = 0
    },
    onPanResponderEnd: () => {
      // A replacement contact can arrive before the remaining finger moves.
      state.distance = 0
    },
    onPanResponderMove: (event, gesture) => {
      const [first, second] = event.nativeEvent.touches
      if (first && second) {
        const current = Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY)
        if (
          state.distance &&
          (current > state.distance * 1.7 || current < state.distance / 1.7)
        ) {
          zoom(current > state.distance ? 1 : -1)
          state.distance = current
        } else if (!state.distance) state.distance = current
      } else {
        pan(state.x - gesture.dx, state.y - gesture.dy)
        state.distance = 0
      }
      state.x = gesture.dx
      state.y = gesture.dy
    },
  })
}

export function MapGestureFrame({ label, pan, zoom }: GestureProps) {
  const responder = useMemo(() => createMapResponder(pan, zoom), [pan, zoom])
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
      onPress={() => void Linking.openURL(href)}
    >
      {children}
    </View>
  )
}
