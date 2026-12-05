import type { ComponentType } from 'react'

type Loaders = Record<string, () => ComponentType<any>>

export const w12Loaders: Loaders = {
  W12Button: () => require('./W12Scenarios').W12Button,
  W12Checkbox: () => require('./W12Scenarios').W12Checkbox,
  W12Dialog: () => require('./W12Scenarios').W12Dialog,
  W12ListItem: () => require('./W12Scenarios').W12ListItem,
  W12RadioGroup: () => require('./W12Scenarios').W12RadioGroup,
  W12Select: () => require('./W12Scenarios').W12Select,
  W12Slider: () => require('./W12Scenarios').W12Slider,
  W12Switch: () => require('./W12Scenarios').W12Switch,
  W12Tabs: () => require('./W12Scenarios').W12Tabs,
  W12Toast: () => require('./W12Scenarios').W12Toast,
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

export const useCases = createWebRegistry(w12Loaders)
