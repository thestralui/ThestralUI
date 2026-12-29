export function hasTextFeature(
  capabilities: { modules: Readonly<Record<string, unknown>> },
  feature: 'textRedaction' | 'plainLabels'
) {
  const components = capabilities.modules.ThestralComponents as
    | { textRedaction?: boolean; plainLabels?: boolean }
    | undefined
  return components?.[feature]
}
