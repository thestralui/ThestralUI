export let hasDialogTitle: (host: unknown, id: string) => boolean

export let descriptionPresent: (host: unknown, expected?: string) => boolean

export function bindDialogLabels(host: {
  hasDialogTitle: typeof hasDialogTitle
  descriptionPresent: typeof descriptionPresent
}) {
  ;({ hasDialogTitle, descriptionPresent } = host)
}
