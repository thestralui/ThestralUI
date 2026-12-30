import type { ComponentType } from 'react'

export let optionalNativeView: <Props = Record<string, unknown>>(
  available: unknown,
  ...names: [module: string, view?: string]
) => ComponentType<Props> | undefined

export function bindOptionalView(host: {
  optionalNativeView: typeof optionalNativeView
}) {
  ;({ optionalNativeView } = host)
}
