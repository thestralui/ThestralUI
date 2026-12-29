import { nativeControlView } from './nativeControlView'
import { createGlassHosts, type GlassHosts } from './glassHosts'

const hosts = createGlassHosts(nativeControlView)
export function loadGlassModules(): GlassHosts {
  return hosts
}
