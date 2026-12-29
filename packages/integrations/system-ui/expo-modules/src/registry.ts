import type { ControlSnapshot } from '../../../../contracts/src/system-ui/controls'

export const expoModules = {
  ui: 'ExpoUI',
  glass: 'ExpoGlassEffect',
  blur: 'ExpoBlur',
} as const

// Expo's module registry is a host object. Snapshot the known keys individually,
// including non-enumerable entries, once the native runtime has initialized.
export function snapshotControls(
  registered: readonly string[],
  platform: ControlSnapshot<unknown>['platform'],
  osVersion: number | string,
  registry: Record<string, any> = {},
  isPad?: boolean
): ControlSnapshot<any> {
  const version = Number.parseFloat(String(osVersion)) || 0
  const modules: Record<string, any> = Object.create(null)
  // Burnt remains an optional peer. Snapshot its event emitter when linked
  // without requiring it at startup in applications that do not use Toast.
  for (const name of [...registered, 'Burnt']) {
    const host = registry[name]
    if (host != null) modules[name] = host
  }
  return Object.freeze({
    platform,
    version,
    modules: Object.freeze(modules),
    isPad,
    liquidGlassActive:
      platform === 'ios' &&
      version >= 26 &&
      modules.ThestralGlass?.liquidGlassActive === true,
  })
}

// Expo can return a wrapper even for a view absent from its module.
// Keep each lookup scoped to the registry that supplied the view manager.
export function createViewLookup(
  getViewConfig?: (module: string, view: string) => unknown
): ((module: string, view: string) => boolean) | undefined {
  if (!getViewConfig) return
  const views = new Map<string, boolean>()
  return (module: string, view: string) => {
    const key = module + '.' + view
    if (!views.has(key)) views.set(key, getViewConfig(module, view) != null)
    return views.get(key)!
  }
}

export function missingRegistration(
  modules: Readonly<Record<string, any>>,
  entry: { module: string; view?: string; method?: string },
  viewExists?: (module: string, view: string) => boolean
): string | undefined {
  const module = modules[entry.module]
  if (!module) return entry.module
  if (entry.view && viewExists && !viewExists(entry.module, entry.view))
    return entry.module + '.' + entry.view
  if (entry.method && typeof module[entry.method] !== 'function')
    return entry.module + '.' + entry.method
}
