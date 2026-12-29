import type { ComponentType } from 'react'

export function optionalNativeView<Props = Record<string, unknown>>(
  available: unknown,
  ...names: [module: string, view?: string]
): ComponentType<Props> | undefined
