import { isAndroid } from '../../../runtime/environment'
import { minimumControlSize } from '../../overlays/presentation/presentation-metrics'
import {
  clusterCenter as centerPin,
  visibleMapPins as pins,
  type MapMarker,
} from './map.model'
export {
  centeredOrigin,
  fitMapCamera,
  mapPoint,
  mapZoom,
  pinGlyph,
  tileSize,
  tileWindow,
  validMarker,
  zoomControls,
} from './map.model'

export function clusterCenter(center: number, span: number, extent: number) {
  return centerPin(center, span, extent, isAndroid)
}

export function visibleMapPins(
  markers: readonly MapMarker[],
  camera: { x: number; y: number; zoom: number },
  width: number,
  height: number,
  group: boolean,
  clusterTarget?: number
) {
  return pins(
    markers,
    camera,
    width,
    height,
    group,
    isAndroid,
    minimumControlSize,
    clusterTarget
  )
}
