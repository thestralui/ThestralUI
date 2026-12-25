import { resolveControl } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { useCallback, useSyncExternalStore } from 'react'
import type { PortalRelayProps } from './PortalRelay'

const Host = nativeControlView('Portal')

export function hasPortalRelay() {
  const owner = resolveControl('Portal')
  return owner.kind === 'native' && owner.view === 'PortalRelayView'
}

type Layout = { width: number; height: number }
type Listener = () => void
type Pair = {
  sourceStyle?: { width: number; height?: number }
  targetStyle?: { height: number }
  source?: Listener
  destination?: Listener
}

// Fabric still lays the children out under their source. Let Yoga use the
// destination's available width and reserve the resulting height in flow.
const pairs = new Map<string, Pair>()

export function PortalRelay({
  portalName,
  destination = false,
  passThrough = false,
  fill = false,
  children,
}: PortalRelayProps) {
  const subscribe = useCallback(
    (notify: Listener) => {
      if (passThrough) return () => {}
      const pair = pairs.get(portalName) ?? {}
      pairs.set(portalName, pair)
      const side = destination ? 'destination' : 'source'
      pair[side] = notify
      return () => {
        if (pair[side] === notify) delete pair[side]
        if (!pair.source && !pair.destination) pairs.delete(portalName)
      }
    },
    [portalName, destination, passThrough]
  )
  const read = () => pairs.get(portalName)?.[destination ? 'targetStyle' : 'sourceStyle']
  const extent = useSyncExternalStore(subscribe, read, read)
  function measure({ nativeEvent: { layout } }: { nativeEvent: { layout: Layout } }) {
    const pair = pairs.get(portalName)
    if (!pair) return
    if (destination) {
      const height = fill ? layout.height : undefined
      if (pair.sourceStyle?.width === layout.width && pair.sourceStyle.height === height)
        return
      pair.sourceStyle = { width: layout.width, height }
      pair.source?.()
    } else if (pair.targetStyle?.height !== layout.height) {
      pair.targetStyle = { height: layout.height }
      pair.destination?.()
    }
  }
  return (
    <Host
      collapsable={false}
      pointerEvents="box-none"
      portalName={portalName}
      destination={destination}
      passThrough={passThrough}
      onLayout={(fill && !destination) || passThrough ? undefined : measure}
      style={
        passThrough
          ? destination
            ? { display: 'none' }
            : undefined
          : destination
            ? fill
              ? { position: 'absolute', inset: 0 }
              : { ...extent, alignSelf: 'stretch' }
            : {
                position: 'absolute',
                ...(extent ?? (fill ? { inset: 0 } : { width: '100%' })),
              }
      }
    >
      {children}
    </Host>
  )
}
