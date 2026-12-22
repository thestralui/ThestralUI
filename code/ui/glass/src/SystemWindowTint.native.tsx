import { getNativeCapabilities } from '@thestralui/constants'
import { useSystemAccent } from './nativeAppearance'
import { loadGlassModules } from './nativeModules'

const { NativeWindowTint } = loadGlassModules()

function WindowAccent() {
  const accent = useSystemAccent()
  if (accent == null || !NativeWindowTint) return null
  return (
    <NativeWindowTint
      controlAccent={accent}
      accessible={false}
      accessibilityElementsHidden
      pointerEvents="none"
      style={{ position: 'absolute', width: 0, height: 0 }}
    />
  )
}

export function SystemWindowTint() {
  return getNativeCapabilities().platform === 'ios' && NativeWindowTint ? (
    <WindowAccent />
  ) : null
}
