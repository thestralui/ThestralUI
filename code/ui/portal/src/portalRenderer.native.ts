import type { PortalRenderer } from './portalRendererTypes'

// Load a renderer shim only after the app explicitly opts in to portals.
export function loadPortalRenderer(fabric: boolean): PortalRenderer {
  return fabric
    ? require('react-native/Libraries/Renderer/shims/ReactFabric')
    : require('react-native/Libraries/Renderer/shims/ReactNative')
}
