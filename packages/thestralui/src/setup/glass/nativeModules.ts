import { resolveControl } from '../constants/index'
import { loadGlassModules as loadHosts } from '../native/loadGlassModules'

const hosts = {
  ...loadHosts(),
  // Resolve the host lazily, just like nativeControlView. Compatibility mode
  // on iOS 26 still uses GlassView even when Liquid Glass is turned off.
  get usesSystemMaterial() {
    const surface = resolveControl('Glass')
    return surface.kind === 'native' && surface.usesSystemMaterial === true
  },
}

export function loadGlassModules(): ReturnType<typeof loadHosts> & {
  readonly usesSystemMaterial: boolean
} {
  return hosts
}
