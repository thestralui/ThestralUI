import { formatControlMessage } from '../../../../../core/src/messages'
import { useState } from 'react'
import { mapZoom, validMarker } from './map-projection'
import type { MapProps } from '../../actions/system-service-button/system-service-types'
export function createSystemMap(
  MapHost: React.ElementType,
  isAndroid: boolean,
  useThemeScheme: () => string | undefined,
  useMessages: () => { 'map.cluster': string }
) {
  return function Map(props: MapProps) {
    const scheme = useThemeScheme()
    const [counts, setCounts] = useState<number[]>([])
    const messages = useMessages()
    const clusterLabel =
      props.labels?.cluster ??
      ((count: number) =>
        formatControlMessage(messages['map.cluster'], {
          label: props.label,
          count: props.labels?.count?.(count) ?? count,
        }))
    return (
      <MapHost
        {...(isAndroid && { dark: scheme === 'dark' })}
        identifier={props.testID}
        mapLabel={props.label}
        zoomOnCluster={props.zoomOnCluster}
        showsPointsOfInterest={props.showsPointsOfInterest}
        clusterLabels={
          counts.length > 0
            ? Object.fromEntries(
                counts.map((count) => [String(count), clusterLabel(count)])
              )
            : undefined
        }
        onClusterCounts={({ nativeEvent }: { nativeEvent: { counts: number[] } }) =>
          setCounts(nativeEvent.counts)
        }
        style={{ height: props.height ?? 260, alignSelf: 'stretch' }}
        places={props.markers.filter(validMarker)}
        camera={{
          latitude: props.center.latitude,
          longitude: props.center.longitude,
          zoom: mapZoom(props.zoom),
        }}
        onSelectPlace={({ nativeEvent }: { nativeEvent: { id: string } }) =>
          props.onSelect?.(nativeEvent.id)
        }
      />
    )
  }
}
