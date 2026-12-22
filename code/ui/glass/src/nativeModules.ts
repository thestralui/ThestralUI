import { getNativeCapabilities } from '@thestralui/constants'
import { controlHost } from '@thestralui/native'

// The public entries share one cached host per module/view. Accessors avoid
// initializing unrelated system controls when importing only the Glass surface.
const hosts = {
  get GlassView() {
    return controlHost('Glass')
  },
  get GlassContainer() {
    return getNativeCapabilities().platform === 'ios' ? controlHost('GlassGroup') : null
  },
  get NativeButton() {
    return controlHost('GlassButton')
  },
  get NativeInput() {
    return controlHost('SystemPicker')
  },
  get NativeWindowTint() {
    return getNativeCapabilities().platform === 'ios'
      ? controlHost('SystemWindowTint')
      : null
  },
  get NativePageControl() {
    return getNativeCapabilities().platform === 'ios'
      ? controlHost('PageIndicator')
      : null
  },
}
export function loadGlassModules() {
  return hosts
}
