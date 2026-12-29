export let hasTextFeature: (
  capabilities: {
    modules: Readonly<Record<string, unknown>>
  },
  feature: 'textRedaction' | 'plainLabels'
) => boolean | undefined

export function bindTextFeatures(host: { hasTextFeature: typeof hasTextFeature }) {
  ;({ hasTextFeature } = host)
}
