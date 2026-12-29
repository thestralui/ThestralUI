import type { Variable } from '@thestralui/core/style/config/schema'

export let getOrCreateVariable: (value: unknown) => Variable

export function bindCssVariables(host: {
  getOrCreateVariable: typeof getOrCreateVariable
}) {
  ;({ getOrCreateVariable } = host)
}
