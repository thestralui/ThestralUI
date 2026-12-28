import type { ComponentType } from 'react'

type Loaders = Record<string, () => ComponentType<any>>

export const nativeCrossPlatformLoaders: Loaders = {
  NativeCrossPlatformButton: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformButton,
  NativeCrossPlatformCheckbox: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformCheckbox,
  NativeCrossPlatformDialog: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformDialog,
  NativeCrossPlatformListItem: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformListItem,
  NativeCrossPlatformRadioGroup: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformRadioGroup,
  NativeCrossPlatformSelect: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformSelect,
  NativeCrossPlatformSlider: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformSlider,
  NativeCrossPlatformSwitch: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformSwitch,
  NativeCrossPlatformTabs: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformTabs,
  NativeCrossPlatformToast: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformToast,
}

export function createWebRegistry(loaders: Loaders) {
  const useCases: Record<string, ComponentType<any>> = {}
  for (const key of Object.keys(loaders)) {
    Object.defineProperty(useCases, key, {
      enumerable: true,
      configurable: true,
      get: () => loaders[key](),
    })
  }
  return useCases
}

export const useCases = createWebRegistry(nativeCrossPlatformLoaders)
