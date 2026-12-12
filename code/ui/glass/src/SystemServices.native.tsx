import { optionalNativeView } from './optionalNativeView'
import { settleApplePayment } from './applePayment'
import { View, useThemeScheme } from '@thestralui/core'
import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes'
import { useState } from 'react'
import type { NativeSyntheticEvent } from 'react-native'
import { mapZoom, validMarker } from './mapProjection'
import type {
  LivePhotoProps,
  MapProps,
  SystemServiceButtonProps,
} from './systemServiceTypes'

const services = (globalThis as any).expo?.modules?.ThestralPlaces

function nativeView(name: string) {
  return optionalNativeView(services, 'ThestralPlaces', name)
}

const ButtonHost = nativeView('ServiceButtonView')
const MapHost = nativeView('PlaceMapView')
const PhotoHost = nativeView('PairedPhotoView')

export function SystemServiceButton({
  kind,
  testID,
  onPress,
  disabled = false,
  fallback,
}: SystemServiceButtonProps) {
  const appearance = useThemeScheme()
  return ButtonHost ? (
    <ButtonHost
      kind={kind}
      enabled={!disabled}
      identifier={testID}
      appearance={appearance}
      style={{ alignSelf: 'stretch', height: 46, minWidth: 140 }}
      onActivate={onPress}
    />
  ) : (
    <>{fallback}</>
  )
}

export function Map(props: MapProps) {
  const [counts, setCounts] = useState<number[]>([])
  if (!MapHost) {
    const { PortableMap } = require('./PortableMap') as typeof import('./PortableMap')
    return <PortableMap {...props} />
  }
  const clusterLabel = props.labels?.cluster
  return (
    <MapHost
      identifier={props.testID}
      mapLabel={props.label}
      clusterLabels={
        clusterLabel &&
        Object.fromEntries(counts.map((count) => [String(count), clusterLabel(count)]))
      }
      onClusterCounts={({ nativeEvent }: NativeSyntheticEvent<{ counts: number[] }>) =>
        setCounts(nativeEvent.counts)
      }
      style={{ height: props.height ?? 260, alignSelf: 'stretch' }}
      places={props.markers.filter(validMarker)}
      camera={{
        latitude: props.center.latitude,
        longitude: props.center.longitude,
        zoom: mapZoom(props.zoom),
      }}
      onSelectPlace={({ nativeEvent }: NativeSyntheticEvent<{ id: string }>) =>
        props.onSelect?.(nativeEvent.id)
      }
    />
  )
}

export function LivePhoto({
  source,
  label,
  height = 260,
  testID,
  poster,
  onLoad,
}: LivePhotoProps) {
  const [readySource, setReady] = useState<string>()
  if (!PhotoHost) return <>{poster}</>
  const key = JSON.stringify(source)
  return (
    <View height={height} alignSelf="stretch">
      {readySource !== key && poster}
      <PhotoHost
        style={{ position: 'absolute', inset: 0, opacity: readySource === key ? 1 : 0 }}
        identifier={testID}
        photoLabel={label}
        source={source}
        key={key}
        onPhotoReady={({ nativeEvent }: NativeSyntheticEvent<{ ready: boolean }>) => {
          setReady(nativeEvent.ready ? key : undefined)
          onLoad?.(nativeEvent.ready)
        }}
      />
    </View>
  )
}

export async function signInWithApple(): Promise<{
  user: string
  authorizationCode?: string
  identityToken?: string
} | null> {
  return (await services?.signIn()) ?? null
}

export async function addWalletPass(signedPassURL?: string): Promise<boolean> {
  return (await services?.addPass(signedPassURL ?? null)) ?? false
}

export async function chooseLivePhoto(): Promise<string | null> {
  return (await services?.choosePhoto()) ?? null
}

export function canMakeApplePayment(): boolean {
  return services?.canPay() ?? false
}

export function authorizeApplePayment(
  request: ApplePaymentRequest,
  process: (payment: ApplePaymentAuthorization) => Promise<boolean>
) {
  return settleApplePayment(services, request, process)
}
