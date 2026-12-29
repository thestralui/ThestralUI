export type MapMarker = {
  id: string
  title: string
  latitude: number
  longitude: number
}

export type MapProps = {
  label: string
  markers: readonly MapMarker[]
  center: { latitude: number; longitude: number }
  /** Include the system map’s own points of interest alongside markers. */
  showsPointsOfInterest?: boolean
  /** Initial slippy-map zoom. */
  zoom?: number
  zoomOnCluster?: boolean
  height?: number
  testID?: string
  onSelect?: (id: string) => void
  labels?: {
    zoomIn: string
    zoomOut: string
    cluster?: (count: number) => string
    /** Distinguish equally sized groups and the place chooser on the portable map. */
    group?: (count: number, member: MapMarker, action: 'zoom' | 'choose') => string
    /** The localized number painted inside a group of places. */
    count?: (count: number) => string
    /** Dismiss the place list when zoom cannot separate its markers. */
    cancel?: string
  }
  /** XYZ tile provider and attribution for web and same-style maps. No requests are sent by default. */
  tileSource?: {
    url: (zoom: number, column: number, row: number) => string
    attribution: readonly { title: string; url: string }[]
  }
  /** Optional georeferenced image of a service area, in XYZ tile coordinates. */
  basemap?: {
    source: string
    zoom: number
    tileX: number
    tileY: number
    columns: number
    rows: number
    attribution: readonly { title: string; url: string }[]
  }
}

const latitudeLimit = 85.05112878
export const tileSize = 256
export const pinGlyph = { width: 30, height: 36, minWidth: 20 } as const
export const zoomControls = { inset: 8, gap: 2 } as const

type MapFrame = { left: number; top: number; size: number; tipUp: boolean }
type MapPin = {
  marker: MapMarker
  x: number
  y: number
  count: number
  frame: MapFrame
  choices?: Set<string>
}

function intersects(a: MapFrame, b: MapFrame) {
  return (
    a.left < b.left + b.size &&
    b.left < a.left + a.size &&
    a.top < b.top + b.size &&
    b.top < a.top + a.size
  )
}

export function centeredOrigin(center: number, extent: number) {
  return center - extent / 2
}

// Keep Android hit targets in view without changing their geographic coordinates.
export function clusterCenter(
  center: number,
  span: number,
  extent: number,
  isAndroid: boolean
) {
  if (!isAndroid) return center
  const radius = Math.min(span, extent) / 2
  return Math.max(radius, Math.min(span - radius, center))
}

export function mapZoom(value = 13) {
  return Number.isFinite(value) ? Math.max(1, Math.min(19, Math.round(value))) : 13
}

export function mapPoint(latitude: number, longitude: number, zoom: number) {
  const latitudeRadians =
    (Math.max(-latitudeLimit, Math.min(latitudeLimit, latitude)) * Math.PI) / 180
  const size = tileSize * 2 ** zoom
  return {
    x: (((((longitude + 180) % 360) + 360) % 360) / 360) * size,
    y: Math.max(
      0,
      Math.min(size, ((1 - Math.asinh(Math.tan(latitudeRadians)) / Math.PI) / 2) * size)
    ),
  }
}

export function validMarker(marker: MapMarker) {
  return (
    Number.isFinite(marker.latitude) &&
    Math.abs(marker.latitude) <= 90 &&
    Number.isFinite(marker.longitude) &&
    Math.abs(marker.longitude) <= 180
  )
}

export function tileWindow(
  x: number,
  y: number,
  width: number,
  height: number,
  zoom: number,
  url: NonNullable<MapProps['tileSource']>['url']
) {
  const count = 2 ** zoom
  const tiles: { key: string; uri: string; left: number; top: number }[] = []
  for (
    let row = Math.max(0, Math.floor(y / tileSize));
    row <= Math.min(count - 1, Math.ceil((y + height) / tileSize) - 1);
    row++
  ) {
    for (
      let col = Math.floor(x / tileSize);
      col < Math.ceil((x + width) / tileSize);
      col++
    ) {
      const wrapped = ((col % count) + count) % count
      tiles.push({
        key: `${zoom}/${col}/${row}`,
        uri: url(zoom, wrapped, row),
        left: col * tileSize - x,
        top: row * tileSize - y,
      })
    }
  }
  return tiles
}

// Keep the entire viewport inside an offline image, including after zooming out.
export function fitMapCamera(
  camera: { x: number; y: number; zoom: number },
  width: number,
  height: number,
  image?: MapProps['basemap']
) {
  if (!image || image.rows <= 0 || image.columns <= 0)
    return { ...camera, raster: undefined, minZoom: 1, maxZoom: 19 }
  const minZoom =
    image.zoom +
    Math.ceil(
      Math.log2(
        Math.max(width / (tileSize * image.columns), height / (tileSize * image.rows))
      )
    )
  const maxZoom = image.zoom + 3
  const zoom = mapZoom(Math.max(minZoom, Math.min(maxZoom, camera.zoom)))
  const unit = tileSize * 2 ** (zoom - image.zoom)
  const raster = {
    left: image.tileX * unit,
    top: image.tileY * unit,
    width: image.columns * unit,
    height: image.rows * unit,
  }
  const multiplier = 2 ** (zoom - camera.zoom)
  function clamp(value: number, origin: number, span: number, viewport: number) {
    return span < viewport
      ? origin + span / 2
      : Math.max(
          origin + viewport / 2,
          Math.min(origin + span - viewport / 2, value * multiplier)
        )
  }
  return {
    x: clamp(camera.x, raster.left, raster.width, width),
    y: clamp(camera.y, raster.top, raster.height, height),
    zoom,
    minZoom: Math.max(1, minZoom),
    maxZoom: Math.min(19, maxZoom),
    raster,
  }
}

/** Group nearby projected pins so a group can be selected at the current scale. */
export function visibleMapPins(
  markers: readonly MapMarker[],
  camera: { x: number; y: number; zoom: number },
  width: number,
  height: number,
  group: boolean,
  isAndroid: boolean,
  minimumControlSize: number,
  clusterTarget: number = minimumControlSize
) {
  // Use the same rectangle for collision detection and rendering. Keep the
  // geographic point separate so a merge or zoom never uses a shifted target.
  const zoomLeft = width - zoomControls.inset - minimumControlSize
  const zoomEnd = zoomControls.inset + minimumControlSize * 2 + zoomControls.gap
  function frameAt(x: number, y: number, single: boolean, below = false): MapFrame {
    const size = single ? minimumControlSize : clusterTarget
    const underZoom =
      x + pinGlyph.width / 2 > zoomLeft &&
      y >= zoomEnd &&
      y - (size + pinGlyph.height) / 2 < zoomEnd
    const tipUp =
      isAndroid &&
      single &&
      (below || ((y < pinGlyph.height || underZoom) && y + pinGlyph.height <= height))
    const centerY = single ? y + ((tipUp ? 1 : -1) * pinGlyph.height) / 2 : y
    let top = centeredOrigin(clusterCenter(centerY, height, size, isAndroid), size)
    let left = centeredOrigin(clusterCenter(x, width, size, isAndroid), size)
    // A pan can place even a single pin entirely under the zoom buttons.
    // Move its rendered frame, leaving the projected point intact for zoom.
    if (isAndroid && top < zoomEnd && left + size > zoomLeft) {
      if (zoomLeft >= size) left = zoomLeft - size
      else if (height >= zoomEnd + size) top = zoomEnd
    }
    return { left, top, size, tipUp }
  }
  // Each merge can move the centroid into a third target. At the zoom limit
  // keep the member IDs so the user can still select each individual place.
  function mergeOverlaps(pin: MapPin, placed: MapPin[]) {
    let index = 0
    while (index < placed.length) {
      const near = placed[index]
      if (!intersects(pin.frame, near.frame)) {
        index++
        continue
      }
      if (!group) {
        const choices = near.choices ?? new Set([near.marker.id])
        if (pin.choices) {
          for (const id of pin.choices) choices.add(id)
        } else choices.add(pin.marker.id)
        pin.choices = choices
      }
      const total = pin.count + near.count
      pin.x = (pin.x * pin.count + near.x * near.count) / total
      pin.y = (pin.y * pin.count + near.y * near.count) / total
      pin.marker = near.marker
      pin.count = total
      pin.frame = frameAt(pin.x, pin.y, false)
      placed.splice(index, 1)
      index = 0
    }
  }
  const pins: MapPin[] = []
  const world = tileSize * 2 ** camera.zoom
  for (const marker of markers) {
    if (!validMarker(marker)) continue
    const point = mapPoint(marker.latitude, marker.longitude, camera.zoom)
    const dx = point.x - camera.x
    const x = width / 2 + dx - Math.round(dx / world) * world
    const y = height / 2 + point.y - camera.y
    if (x < 0 || x > width || y < 0 || y > height) continue
    const pointPin = { marker, x, y, count: 1, frame: frameAt(x, y, true) }
    if (group) mergeOverlaps(pointPin, pins)
    pins.push(pointPin)
  }
  // At maximum zoom, try placing the lower pin below its coordinate, then
  // sharing the gap between two points before resorting to a place list.
  // Keep the projected anchors and never displace an unrelated action.
  const size = minimumControlSize
  if (isAndroid && !group && pins.length * size * size <= width * height) {
    // Work from north to south without changing the reader's source order.
    for (const pin of [...pins].sort((a, b) => a.y - b.y)) {
      const near = pins.find(
        (other) => other !== pin && intersects(pin.frame, other.frame)
      )
      if (!near) continue
      const lower = pin.y > near.y ? pin : near
      if (lower.y + pinGlyph.height <= height) {
        const candidate = frameAt(lower.x, lower.y, true, true)
        if (
          !pins.some((other) => other !== lower && intersects(candidate, other.frame))
        ) {
          lower.frame = candidate
          continue
        }
      }
      const [west, east] = pin.x < near.x ? [pin, near] : [near, pin]
      if (east.x - west.x < pinGlyph.minWidth) continue
      // First use equal space. A third action can leave less room on one side.
      for (const split of [
        (west.x + east.x) / 2,
        west.x + pinGlyph.minWidth / 2,
        east.x - pinGlyph.minWidth / 2,
      ]) {
        if (split < size || split + size > width) continue
        const a = { ...west.frame, left: split - size }
        const b = { ...east.frame, left: split }
        if (a.top < zoomEnd && split > zoomLeft) continue
        if (b.top < zoomEnd && split + size > zoomLeft) continue
        if (
          pins.some(
            (other) =>
              other !== west &&
              other !== east &&
              (intersects(a, other.frame) || intersects(b, other.frame))
          )
        )
          continue
        west.frame = a
        east.frame = b
        break
      }
    }
  }
  if (!isAndroid || group) return pins
  const placed: MapPin[] = []
  for (const pin of pins) {
    mergeOverlaps(pin, placed)
    placed.push(pin)
  }
  return placed
}
