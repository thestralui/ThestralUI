export let hasButtonLabel: (id: string | undefined) => boolean

export function bindButtonLabel(host: { hasButtonLabel: typeof hasButtonLabel }) {
  ;({ hasButtonLabel } = host)
}
