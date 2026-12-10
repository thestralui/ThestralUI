import { Text, View, useMessages, useTheme } from '@thestralui/core'
import { Image } from '@thestralui/image'
import { Svg, Path } from '@thestralui/react-native-svg'
import { useCallback, useState } from 'react'
import { MapCredit, MapGestureFrame } from './MapGestureFrame'
import {
  centeredOrigin,
  fitMapCamera,
  mapPoint,
  mapZoom,
  tileSize,
  tileWindow,
  visibleMapPins,
} from './mapProjection'
import { formatControlMessage } from './formatControlMessage'
import { PresentationButton } from './PresentationButton'
import { useControlTypography } from './useControlTypography'
import { systemColorPalettes } from './systemColorPalette'
import type { MapProps } from './systemServiceTypes'

// The pin tip is anchored to its location inside a centered touch target.
const pin = { target: 44, glyphHeight: 36 } as const

export function PortableMap(props: MapProps) {
  const { center, zoom } = props
  return (
    <MapViewport
      key={center.latitude + '/' + center.longitude + '/' + mapZoom(zoom)}
      {...props}
    />
  )
}

function MapViewport({
  basemap,
  center,
  height: requestedHeight = 260,
  label,
  labels,
  markers,
  onSelect,
  testID,
  zoom,
}: MapProps) {
  const messages = useMessages()
  const theme = useTheme()
  const typography = useControlTypography('caption')
  const clusterHeight = Math.max(32, typography.token.lineHeight + 4)
  const clusterTarget = Math.max(44, clusterHeight)
  const initial = mapZoom(zoom)
  const [position, setCamera] = useState(() => ({
    ...mapPoint(center.latitude, center.longitude, initial),
    zoom: initial,
  }))
  const [width, setWidth] = useState(0)
  const [creditHeight, setCreditHeight] = useState(0)
  // Keep enlarged credits reachable without placing them over marker hit targets.
  const separateCredits = creditHeight > 44
  const height = separateCredits
    ? Math.max(44, requestedHeight - creditHeight)
    : requestedHeight
  const camera = fitMapCamera(position, width, height, basemap)
  const pan = useCallback(
    (dx: number, dy: number) =>
      setCamera((old) => {
        const current = fitMapCamera(old, width, height, basemap)
        const world = tileSize * 2 ** current.zoom
        return fitMapCamera(
          {
            x: basemap ? current.x + dx : (((current.x + dx) % world) + world) % world,
            y: Math.min(world, Math.max(0, current.y + dy)),
            zoom: current.zoom,
          },
          width,
          height,
          basemap
        )
      }),
    [basemap, width, height]
  )
  const scale = useCallback(
    (step: number) =>
      setCamera((old) => {
        const current = fitMapCamera(old, width, height, basemap)
        const next = mapZoom(current.zoom + step),
          factor = 2 ** (next - current.zoom)
        return fitMapCamera(
          { x: current.x * factor, y: current.y * factor, zoom: next },
          width,
          height,
          basemap
        )
      }),
    [basemap, width, height]
  )
  const left = centeredOrigin(camera.x, width),
    top = centeredOrigin(camera.y, height)
  return (
    <View
      testID={testID}
      minHeight={requestedHeight}
      alignSelf="stretch"
      overflow="hidden"
      backgroundColor="background"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View height={height} overflow="hidden">
        {basemap && camera.raster && (
          <Image
            src={basemap.source}
            alt=""
            aria-hidden
            pointerEvents="none"
            objectFit="fill"
            position="absolute"
            left={camera.raster.left - left}
            top={camera.raster.top - top}
            width={camera.raster.width}
            height={camera.raster.height}
          />
        )}
        {!basemap &&
          width > 0 &&
          tileWindow(left, top, width, height, camera.zoom).map((tile) => (
            <Image
              key={tile.key}
              src={tile.uri}
              alt=""
              aria-hidden
              pointerEvents="none"
              position="absolute"
              left={tile.left}
              top={tile.top}
              width={tileSize}
              height={tileSize}
            />
          ))}
        <MapGestureFrame label={label} pan={pan} zoom={scale} />
        {width > 0 &&
          visibleMapPins(
            markers,
            camera,
            width,
            height,
            camera.zoom < (basemap ? basemap.zoom + 3 : 19),
            clusterTarget
          ).map(({ marker, x, y, count }) => {
            if (count > 1)
              return (
                <PresentationButton
                  key={marker.id}
                  testID={'map-cluster-' + marker.id}
                  position="absolute"
                  left={centeredOrigin(x, clusterTarget)}
                  top={centeredOrigin(y, clusterTarget)}
                  minWidth={clusterTarget}
                  minHeight={clusterTarget}
                  backgroundColor="transparent"
                  alignItems="center"
                  justifyContent="center"
                  aria-label={
                    labels?.cluster?.(count) ??
                    formatControlMessage(messages['map.cluster'], { label, count })
                  }
                  onPress={() =>
                    setCamera(
                      fitMapCamera(
                        { x: (x + left) * 2, y: (y + top) * 2, zoom: camera.zoom + 1 },
                        width,
                        height,
                        basemap
                      )
                    )
                  }
                >
                  <View
                    borderRadius={clusterHeight}
                    minWidth={clusterHeight}
                    minHeight={clusterHeight}
                    flexShrink={0}
                    paddingHorizontal="1.5"
                    borderWidth={2}
                    borderColor="background"
                    backgroundColor="color"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Text {...typography.text} color="background">
                      {count}
                    </Text>
                  </View>
                </PresentationButton>
              )
            return (
              <PresentationButton
                key={marker.id}
                testID={'map-pin-' + marker.id}
                position="absolute"
                width={pin.target}
                height={pin.target}
                left={centeredOrigin(x, pin.target)}
                top={centeredOrigin(y, pin.target + pin.glyphHeight)}
                alignItems="center"
                justifyContent="center"
                backgroundColor="transparent"
                aria-label={marker.title}
                onPress={() => onSelect?.(marker.id)}
              >
                <Svg width={30} height={pin.glyphHeight} viewBox="0 0 24 28" aria-hidden>
                  <Path
                    fill={
                      theme.accent?.val ??
                      theme['accent-background']?.val ??
                      systemColorPalettes.light.systemLink
                    }
                    stroke={theme.white?.val ?? systemColorPalettes.light.systemSurface}
                    strokeWidth={1.5}
                    d="M12 1a9 9 0 0 0-9 9c0 6 9 16 9 16s9-10 9-16a9 9 0 0 0-9-9Zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z"
                  />
                </Svg>
              </PresentationButton>
            )
          })}
        <View position="absolute" top="2" right="2" gap="0.5">
          {([1, -1] as const).map((step) => (
            <PresentationButton
              key={step}
              width={44}
              height={44}
              alignItems="center"
              justifyContent="center"
              aria-label={
                step === 1
                  ? (labels?.zoomIn ?? messages['map.zoomIn'])
                  : (labels?.zoomOut ?? messages['map.zoomOut'])
              }
              disabled={mapZoom(camera.zoom + step) === camera.zoom}
              onPress={() => scale(step)}
            >
              <Svg width={20} height={20} viewBox="0 0 20 20" aria-hidden>
                <Path
                  stroke={theme.color?.val ?? systemColorPalettes.light.systemLabel}
                  strokeWidth={2}
                  d={step === 1 ? 'M3 10h14M10 3v14' : 'M3 10h14'}
                />
              </Svg>
            </PresentationButton>
          ))}
        </View>
      </View>
      <View
        onLayout={(event) => setCreditHeight(event.nativeEvent.layout.height)}
        alignSelf="flex-end"
        position={separateCredits ? 'relative' : 'absolute'}
        right={0}
        bottom={0}
        maxWidth="100%"
        flexDirection="row"
        flexWrap="wrap"
        justifyContent="flex-end"
        gap="1"
        paddingHorizontal="1"
        backgroundColor="background"
      >
        {(
          basemap?.attribution ?? [
            {
              title: '© OpenStreetMap contributors',
              url: 'https://www.openstreetmap.org/copyright',
            },
          ]
        ).map((credit) => (
          <MapCredit key={credit.url} href={credit.url}>
            <Text {...typography.text} color="color">
              {credit.title}
            </Text>
          </MapCredit>
        ))}
      </View>
    </View>
  )
}
