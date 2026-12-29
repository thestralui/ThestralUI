import type { ControlHosts } from './controlHost.native'

export type { ControlHosts } from './controlHost.native'

export function createControlHosts(
  _options: Parameters<typeof import('./controlHost.native').createControlHosts>[0]
): ControlHosts {
  return {
    controlHost: () => null,
    selectTriggerHost: () => null,
  }
}
