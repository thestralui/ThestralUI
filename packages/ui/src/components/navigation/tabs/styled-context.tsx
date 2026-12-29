import { createStyledContext } from '../../../styling/createStyledContext'
import type { TabsProps } from './tabs.parts'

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
