export function listenForSearchShortcut(
  open: () => void | false,
  searchKey: string,
  field?: boolean
): (() => void) | undefined
