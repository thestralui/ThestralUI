export let listenForSearchShortcut: (
  open: () => void | false,
  searchKey: string,
  field?: boolean
) => (() => void) | undefined

export function bindNavigationShortcut(host: {
  listenForSearchShortcut: typeof listenForSearchShortcut
}) {
  ;({ listenForSearchShortcut } = host)
}
