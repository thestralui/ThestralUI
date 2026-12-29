import type { ComponentType } from 'react'
import type { SafeAreaMetrics } from '@thestralui/contracts/environment/insets'

export let getListener: (
  platform: string
) => ComponentType<{ onChange(metrics: SafeAreaMetrics): void }> | undefined

export function bindListener(host: { getListener: typeof getListener }) {
  ;({ getListener } = host)
}
