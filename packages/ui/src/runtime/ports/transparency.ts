type MaterialSettings = {
  isTransparencyReduced?: () => boolean
  addListener: (
    name: 'transparencyChanged',
    listener: (event: { reduced: boolean }) => void
  ) => {
    remove: () => void
  }
}
type Accessibility = {
  addEventListener?(
    event: 'reduceTransparencyChanged',
    listener: (value: boolean) => void
  ): {
    remove(): void
  }
  isReduceTransparencyEnabled?(): Promise<boolean>
}

export let createTransparencySource: (
  readMaterial: () => MaterialSettings | undefined,
  readAccessibility: () => Accessibility
) => {
  subscribe: (listener: () => void) => () => void
  observeMaterialTransparency: (
    receive: (value: boolean) => void
  ) => (() => void) | undefined
  getSnapshot: () => boolean
}

export function bindTransparency(host: {
  createTransparencySource: typeof createTransparencySource
}) {
  ;({ createTransparencySource } = host)
}
