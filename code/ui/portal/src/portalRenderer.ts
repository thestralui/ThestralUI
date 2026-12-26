import type { PortalRenderer } from './portalRendererTypes'

// React DOM provides its own portal implementation.
export function loadPortalRenderer(_fabric: boolean): PortalRenderer | undefined {
  return undefined
}
