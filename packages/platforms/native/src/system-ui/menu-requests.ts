export { encodeMenuItems } from './menu-items'

type MenuHost = {
  platform: string
  modules: {
    ThestralGlass?: {
      resolveMenuItems(request: string, items: readonly object[]): Promise<void>
    }
    ThestralMaterialControls?: {
      resolveMenuItems(request: string, items: string): Promise<void>
    }
    ThestralMaterial?: {
      prepareMenuReturn?(anchorID: string): Promise<void>
    }
  }
}

export function resolveMenuRequest(
  { platform, modules }: MenuHost,
  request: string,
  items: readonly object[]
) {
  return platform === 'android'
    ? modules.ThestralMaterialControls?.resolveMenuItems(request, JSON.stringify(items))
    : modules.ThestralGlass?.resolveMenuItems(request, items)
}

export function prepareMenuReturn({ modules }: MenuHost, anchorID: string) {
  void modules.ThestralMaterial?.prepareMenuReturn?.(anchorID).catch(() => {})
}
