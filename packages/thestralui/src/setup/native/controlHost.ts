import type { ControlHosts } from '@thestralui/expo-modules/resolve-host'

export type { ControlHosts } from '@thestralui/expo-modules/resolve-host'

export function createControlHosts(
  _options: Parameters<
    typeof import('@thestralui/expo-modules/resolve-host').createControlHosts
  >[0]
): ControlHosts {
  return {
    controlHost: () => null,
    selectTriggerHost: () => null,
  }
}
