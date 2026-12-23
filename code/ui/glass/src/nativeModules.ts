import { nativeControlView } from '@thestralui/native'

// These are component declarations. Only mounting one consults the native
// registry, so styled() can inspect the entire entry without a linked runtime.
const hosts = {
  GlassView: nativeControlView('Glass'),
  GlassContainer: nativeControlView('GlassGroup'),
  NativeButton: nativeControlView('GlassButton'),
  NativeWindowTint: nativeControlView('SystemWindowTint'),
  NativePageControl: nativeControlView('PageIndicator'),
}

export function loadGlassModules() {
  return hosts
}
