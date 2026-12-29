import type { ComponentType } from 'react'
import type { SafeAreaMetrics } from '../../../../contracts/src/environment/insets'

export function getListener(
  platform: string
): ComponentType<{ onChange(metrics: SafeAreaMetrics): void }> | undefined
