import type { MapMarker } from './systemServiceTypes'

const latitudeLimit = 85.05112878
export const tileSize = 256

export function centeredOrigin(center: number, extent: number) {
  return center - extent / 2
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
  zoom: number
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
        uri: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${row}.png`,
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
  image?: import('./systemServiceTypes').MapProps['basemap']
) {
  if (!image || image.rows <= 0 || image.columns <= 0)
    return { ...camera, raster: undefined }
  const minZoom =
    image.zoom +
    Math.ceil(
      Math.log2(
        Math.max(width / (tileSize * image.columns), height / (tileSize * image.rows))
      )
    )
  const zoom = mapZoom(Math.max(minZoom, Math.min(image.zoom + 3, camera.zoom)))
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
  clusterTarget = 44
) {
  const pins: { marker: MapMarker; x: number; y: number; count: number }[] = []
  const world = tileSize * 2 ** camera.zoom
  for (const marker of markers) {
    if (!validMarker(marker)) continue
    const point = mapPoint(marker.latitude, marker.longitude, camera.zoom)
    const dx = point.x - camera.x
    const x = width / 2 + dx - Math.round(dx / world) * world
    const y = height / 2 + point.y - camera.y
    if (x < 0 || x > width || y < 0 || y > height) continue
    const pointPin = { marker, x, y, count: 1 }
    if (group) {
      // A pin's tip sits at its coordinate. A cluster is centered on its coordinate.
      // Recheck after each merge because the weighted center can reach another group.
      let index = 0
      while (index < pins.length) {
        const near = pins[index]
        const target = pointPin.count === 1 ? 44 : clusterTarget
        const neighbourTarget = near.count === 1 ? 44 : clusterTarget
        const separation = (target + neighbourTarget) / 2
        const middle = pointPin.y - (pointPin.count === 1 ? 18 : 0)
        const neighbourMiddle = near.y - (near.count === 1 ? 18 : 0)
        if (
          Math.abs(pointPin.x - near.x) >= separation ||
          Math.abs(middle - neighbourMiddle) >= separation
        ) {
          index++
          continue
        }
        const total = pointPin.count + near.count
        pointPin.x = (pointPin.x * pointPin.count + near.x * near.count) / total
        pointPin.y = (pointPin.y * pointPin.count + near.y * near.count) / total
        pointPin.marker = near.marker
        pointPin.count = total
        pins.splice(index, 1)
        index = 0
      }
    }
    pins.push(pointPin)
  }
  return pins
}
