import { nativeControlView } from './nativeControlView'
import {
  createGlassHosts,
  type GlassHosts,
} from '@thestralui/native/system-ui/glass-hosts'

const hosts = createGlassHosts(nativeControlView)
export function loadGlassModules(): GlassHosts {
  return hosts
}
