export let inspectStyles: (node: unknown) => void

export let inspectComponent: (
  readHost: () => unknown,
  displayName: string | undefined,
  options: boolean | { key?: string; delay?: number } | undefined,
  caption: () => Promise<object>
) => (() => void) | undefined

export function bindInspector(host: {
  inspectStyles: typeof inspectStyles
  inspectComponent: typeof inspectComponent
}) {
  ;({ inspectStyles, inspectComponent } = host)
}
