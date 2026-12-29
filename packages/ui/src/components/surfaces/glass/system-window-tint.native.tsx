import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useSystemAccent } from '../../../hooks/native-appearance'
import { loadGlassModules } from '../../../styling/ports/glass-modules'


function WindowAccent() {
    const { NativeWindowTint } = loadGlassModules()
  const accent = useSystemAccent()
  if (accent == null) return null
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
  return getNativeCapabilities().platform === 'ios' ? <WindowAccent /> : null
}
