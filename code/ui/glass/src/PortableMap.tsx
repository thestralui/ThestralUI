import { isAndroid, Text, View, useMessages, useTheme } from '@thestralui/core'
import { Image } from '@thestralui/image'
import { Svg, Path } from '@thestralui/react-native-svg'
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
} from 'react'
import { MapCredit, MapGestureFrame } from './MapGestureFrame'
import {
  centeredOrigin,
  fitMapCamera,
  mapPoint,
  mapZoom,
  pinGlyph,
  tileSize,
  tileWindow,
  validMarker,
  visibleMapPins,
  zoomControls,
} from './mapProjection'
import { formatControlMessage } from './formatControlMessage'
import { minimumControlSize, presentationCorners } from './presentationMetrics'
import { optionalNativeView } from './optionalNativeView'
import { PresentationButton } from './PresentationButton'
import { PresentationSurface } from './PresentationSurface'
import { useControlTypography } from './useControlTypography'
import { systemColorPalettes } from './systemColorPalette'
import type { MapProps } from './systemServiceTypes'

const DisabledButton = optionalNativeView(
  isAndroid &&
    (globalThis as any).expo?.modules?.ThestralMaterial?.disabledButtonAvailable,
  'ThestralMaterial',
  'MaterialDisabledButton'
)

// Keep the tip on the marker even when Android moved its hit target inward.
// Only shift the glyph itself where it would be clipped by the map edge.
function glyphProps(x: number, y: number, size: number, tipUp: boolean) {
  if (!isAndroid) return { width: pinGlyph.width, height: pinGlyph.height }
  const width = Math.min(
    pinGlyph.width,
    Math.max(pinGlyph.minWidth, 2 * Math.min(x, size - x))
  )
  const height = (width * pinGlyph.height) / pinGlyph.width
  return {
    width,
    height,
    style: {
      position: 'absolute' as const,
      left: Math.max(0, Math.min(size - width, x - width / 2)),
      top: Math.max(0, Math.min(size - height, tipUp ? y : y - height)),
    },
  }
}

export function PortableMap(props: MapProps) {
  const { center, zoom } = props
  return (
    <MapViewport
      key={center.latitude + '/' + center.longitude + '/' + mapZoom(zoom)}
      {...props}
    />
  )
}

// A pin, a zoom cluster and a place chooser can share the same first marker.
// Give each Android target its own lifetime, even if a removed pin returns.
function MapTarget({
  targetID,
  activate,
  ...props
}: ComponentProps<typeof PresentationButton> & {
  targetID: string
  activate: () => void
}) {
  const current = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => {
    current.current = activate
    return () => {
      current.current = undefined
    }
  }, [activate])
  return (
    <PresentationButton
      {...props}
      testID={targetID}
      onPress={isAndroid ? () => current.current?.() : activate}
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
  // Android scales text separately from layout dimensions. Measure the painted
  // count, including its padding, and retain the largest face for this type size.
  const [face, setFace] = useState<{ type: typeof typography; size: number }>()
  const clusterTarget = Math.max(
    minimumControlSize,
    clusterHeight,
    face?.type === typography ? face.size : 0
  )
  const initial = mapZoom(zoom)
  const [position, setCamera] = useState(() => ({
    ...mapPoint(center.latitude, center.longitude, initial),
    zoom: initial,
  }))
  const [width, setWidth] = useState(0)
  const [creditHeight, setCreditHeight] = useState(0)
  const [choices, setChoices] = useState<ReadonlySet<string>>()
  const pendingChoices = useRef<ReadonlySet<string> | undefined>(undefined)
  const places =
    choices && markers.filter((marker) => choices.has(marker.id) && validMarker(marker))
  // A refresh can retire a place while its Android selection is queued. Retire
  // the whole dialog on membership loss, including a replacement viewport.
  if (choices && places?.length !== choices.size) setChoices(undefined)
  useLayoutEffect(() => {
    pendingChoices.current = choices
    return () => {
      pendingChoices.current = undefined
    }
  }, [choices])
  // Keep enlarged credits reachable without placing them over marker hit targets.
  const separateCredits = creditHeight > 44
  const availableHeight = separateCredits
    ? Math.max(minimumControlSize, requestedHeight - creditHeight)
    : requestedHeight
  // Wrapped attribution may consume most of a compact map. Keep the whole
  // zoom column inside the clipped plane, including its outer insets.
  const height = isAndroid
    ? Math.max(
        availableHeight,
        2 * (minimumControlSize + zoomControls.inset) + zoomControls.gap
      )
    : availableHeight
  const camera = fitMapCamera(position, width, height, basemap)
  // A local raster can run out of detail or coverage before the global limits.
  const canZoomIn = camera.zoom < (isAndroid ? camera.maxZoom : 19)
  const canZoomOut = camera.zoom > (isAndroid ? camera.minZoom : 1)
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
      {/* Android resolves absolute left as start. Longitude increases eastward
          in every locale. Keep the credits outside this coordinate system. */}
      <View height={height} overflow="hidden" direction={isAndroid ? 'ltr' : undefined}>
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
            isAndroid ? canZoomIn : camera.zoom < (basemap ? basemap.zoom + 3 : 19),
            clusterTarget
          ).map(({ marker, x, y, count, frame, choices: members }) => {
            if (count > 1) {
              const caption = labels?.count?.(count) ?? count
              const description =
                labels?.group?.(count, marker, members ? 'choose' : 'zoom') ??
                (!members ? labels?.cluster?.(count) : undefined) ??
                formatControlMessage(messages['map.cluster'], { label, count: caption })
              return (
                <MapTarget
                  key={
                    !isAndroid
                      ? marker.id
                      : members
                        ? 'choose:' + JSON.stringify([...members])
                        : 'zoom:' + camera.zoom + ':' + marker.id
                  }
                  targetID={'map-cluster-' + marker.id}
                  position="absolute"
                  left={frame.left}
                  top={frame.top}
                  minWidth={frame.size}
                  minHeight={frame.size}
                  backgroundColor="transparent"
                  alignItems="center"
                  justifyContent="center"
                  aria-label={description}
                  aria-haspopup={members ? 'dialog' : undefined}
                  activate={() => {
                    if (members) {
                      setChoices((current) => current ?? members)
                      return
                    }
                    setCamera(
                      fitMapCamera(
                        { x: (x + left) * 2, y: (y + top) * 2, zoom: camera.zoom + 1 },
                        width,
                        height,
                        basemap
                      )
                    )
                  }}
                >
                  <View
                    onLayout={
                      isAndroid
                        ? ({ nativeEvent: { layout } }) => {
                            const size = Math.ceil(Math.max(layout.width, layout.height))
                            if (size <= clusterTarget) return
                            setFace((old) =>
                              old?.type === typography && old.size >= size
                                ? old
                                : { type: typography, size }
                            )
                          }
                        : undefined
                    }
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
                      {caption}
                    </Text>
                  </View>
                </MapTarget>
              )
            }
            return (
              <MapTarget
                key={isAndroid ? 'pin:' + marker.id : marker.id}
                targetID={'map-pin-' + marker.id}
                position="absolute"
                width={frame.size}
                height={frame.size}
                left={frame.left}
                top={frame.top}
                alignItems="center"
                justifyContent="center"
                backgroundColor="transparent"
                aria-label={marker.title}
                activate={() => onSelect?.(marker.id)}
              >
                <Svg
                  {...glyphProps(x - frame.left, y - frame.top, frame.size, frame.tipUp)}
                  viewBox="0 0 24 28"
                  aria-hidden
                >
                  <Path
                    transform={frame.tipUp ? 'rotate(180 12 14)' : undefined}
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
              </MapTarget>
            )
          })}
        <View
          position="absolute"
          top={isAndroid ? zoomControls.inset : '2'}
          right={isAndroid ? zoomControls.inset : '2'}
          gap={isAndroid ? zoomControls.gap : '0.5'}
        >
          {([1, -1] as const).map((step) => {
            const disabled = step === 1 ? !canZoomIn : !canZoomOut
            const name =
              step === 1
                ? (labels?.zoomIn ?? messages['map.zoomIn'])
                : (labels?.zoomOut ?? messages['map.zoomOut'])
            const icon = (
              <Svg width={20} height={20} viewBox="0 0 20 20" aria-hidden>
                <Path
                  stroke={theme.color?.val ?? systemColorPalettes.light.systemLabel}
                  strokeWidth={2}
                  strokeOpacity={isAndroid && disabled ? 0.38 : 1}
                  d={step === 1 ? 'M3 10h14M10 3v14' : 'M3 10h14'}
                />
              </Svg>
            )
            if (disabled && DisabledButton)
              return (
                <DisabledButton
                  key={step}
                  accessibilityLabel={name}
                  accessibilityState={{ disabled: true }}
                  importantForAccessibility="yes"
                  style={{ width: minimumControlSize, height: minimumControlSize }}
                >
                  <View
                    flex={1}
                    backgroundColor="background"
                    borderRadius={presentationCorners.button}
                    alignItems="center"
                    justifyContent="center"
                    importantForAccessibility="no-hide-descendants"
                  >
                    {icon}
                  </View>
                </DisabledButton>
              )
            return (
              <PresentationButton
                key={step}
                width={minimumControlSize}
                height={minimumControlSize}
                alignItems="center"
                justifyContent="center"
                aria-label={name}
                tabIndex={isAndroid && disabled ? -1 : 0}
                disabled={disabled}
                onPress={isAndroid && disabled ? undefined : () => scale(step)}
              >
                {icon}
              </PresentationButton>
            )
          })}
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
      {choices && places && (
        <PresentationSurface
          presentation={{
            kind: 'actionSheet',
            request: {
              title: label,
              actions: [
                ...places.map((marker) => ({
                  id: 'map-place-' + marker.id,
                  title: marker.title,
                })),
                {
                  id: 'map-cancel',
                  title: labels?.cancel ?? messages['presentation.cancel'],
                  role: 'cancel',
                },
              ],
            },
            finish({ action }) {
              if (pendingChoices.current !== choices) return
              pendingChoices.current = undefined
              setChoices(undefined)
              if (!action?.startsWith('map-place-')) return
              onSelect?.(action.slice('map-place-'.length))
            },
          }}
        />
      )}
    </View>
  )
}
