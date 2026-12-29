import {
  useCallback,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react'

type PortalRelayProps = {
  portalName: string
  destination?: boolean
  passThrough?: boolean
  fill?: boolean
  children?: ReactNode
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
export function createPortalRelay(
  Host: ComponentType<{
    children?: ReactNode
    portalName: string
    destination: boolean
    passThrough: boolean
    pointerEvents: 'box-none'
    collapsable: boolean
    onLayout?: (event: { nativeEvent: { layout: Layout } }) => void
    style?: object
  }>
) {
  const pairs = new Map<string, Pair>()

  return function PortalRelay({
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
    const read = () =>
      pairs.get(portalName)?.[destination ? 'targetStyle' : 'sourceStyle']
    const extent = useSyncExternalStore(subscribe, read, read)
    function measure({ nativeEvent: { layout } }: { nativeEvent: { layout: Layout } }) {
      const pair = pairs.get(portalName)
      if (!pair) return
      if (destination) {
        const height = fill ? layout.height : undefined
        if (
          pair.sourceStyle?.width === layout.width &&
          pair.sourceStyle.height === height
        )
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
}
