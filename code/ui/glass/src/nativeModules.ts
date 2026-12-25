import { resolveControl } from '@thestralui/constants'
import { loadGlassModules as loadHosts } from '@thestralui/native'

const hosts = {
  ...loadHosts(),
  // Resolve the host lazily, just like nativeControlView. Compatibility mode
  // on iOS 26 still uses GlassView even when Liquid Glass is turned off.
  get usesSystemMaterial() {
    const surface = resolveControl('Glass')
    return surface.kind === 'native' && surface.view === 'SystemMaterialView'
  },
}

export function loadGlassModules(): ReturnType<typeof loadHosts> & {
  readonly usesSystemMaterial: boolean
} {
  return hosts
}
