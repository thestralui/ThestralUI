import { useState } from 'react'
import type { LivePhotoProps } from '../../actions/system-service-button/system-service-types'
export function createLivePhoto(
  PhotoHost: React.ElementType,
  View: React.ElementType,
  isAndroid: boolean,
  hasPhoto: () => unknown
) {
  return function LivePhoto({
    source,
    label,
    height = 260,
    testID,
    poster,
    onLoad,
  }: LivePhotoProps) {
    const [readySource, setReady] = useState<string>()
    if (!hasPhoto()) return null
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
          onPhotoReady={({ nativeEvent }: { nativeEvent: { ready: boolean } }) => {
            setReady(nativeEvent.ready ? key : undefined)
            onLoad?.(nativeEvent.ready)
          }}
        />
      </View>
    )
  }
}
