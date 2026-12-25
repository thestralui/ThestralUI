import { createStyledContext } from '@thestralui/core'
import type { TabsProps } from './Tabs'

export type TabsContextValue = {
  rootScope?: string
  baseId: string
  native?: boolean
  value?: string
  onChange: (value: string) => void
  orientation?: TabsProps['orientation']
  dir?: TabsProps['dir']
  activationMode?: TabsProps['activationMode']
  registerTrigger: () => void
  unregisterTrigger: () => void
  triggersCount: number
}

export const { Provider: TabsProvider, useStyledContext: useTabsContext } =
  createStyledContext<TabsContextValue>(undefined, 'Tabs')
