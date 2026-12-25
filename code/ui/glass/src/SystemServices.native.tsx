import { controlHost, nativeControlView } from '@thestralui/native'
import { getNativeCapabilities, isAndroid } from '@thestralui/constants'
import { settleApplePayment } from './applePayment'
import { View, useMessages, useThemeScheme } from '@thestralui/core'
import { formatControlMessage } from './formatControlMessage'
import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes'
import { useState } from 'react'
import { StyleSheet, type NativeSyntheticEvent } from 'react-native'
import { mapZoom, validMarker } from './mapProjection'
import type {
  LivePhotoProps,
  MapProps,
  SystemServiceButtonProps,
} from './systemServiceTypes'

function services() {
  return getNativeCapabilities().modules.ThestralPlaces
}

const ButtonHost = nativeControlView('SystemServiceButton')
const MapHost = nativeControlView('Map')
const PhotoHost = nativeControlView('LivePhoto')

export function SystemServiceButton({
  kind,
  testID,
  onPress,
  disabled = false,
  style,
}: SystemServiceButtonProps) {
  const appearance = useThemeScheme()
  const height = StyleSheet.flatten(style)?.height
  return (
    <ButtonHost
      kind={kind}
      preferredHeight={typeof height === 'number' ? height : undefined}
      enabled={!disabled}
      identifier={testID}
      {...(isAndroid && { appearance })}
      style={[isAndroid && { alignSelf: 'stretch', minHeight: 48 }, style]}
      onActivate={disabled ? undefined : onPress}
    />
  )
}

export function Map(props: MapProps) {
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
  if (!controlHost('LivePhoto')) return null
  const key = JSON.stringify(source)
  return (
    <View height={height} alignSelf="stretch">
      {!isAndroid && readySource !== key && poster}
      <PhotoHost
        style={{
          position: 'absolute',
          inset: 0,
          opacity: isAndroid || readySource === key ? 1 : 0,
        }}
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
  return (await services()?.signIn()) ?? null
}

export async function addWalletPass(signedPassURL?: string): Promise<boolean> {
  return (await services()?.addPass(signedPassURL ?? null)) ?? false
}

export async function chooseLivePhoto(): Promise<string | null> {
  return (await services()?.choosePhoto()) ?? null
}

export function canMakeApplePayment(supportedNetworks?: readonly string[]): boolean {
  return services()?.canPay(supportedNetworks ?? null) ?? false
}

export function authorizeApplePayment(
  request: ApplePaymentRequest,
  process: (payment: ApplePaymentAuthorization) => Promise<boolean>
) {
  return settleApplePayment(services(), request, process)
}
