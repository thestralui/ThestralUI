import type { SheetRestoration } from '@thestralui/contracts/system-ui/presentations'

type MaterialState = Partial<SheetRestoration> & {
  writeSheetState?(key: string, value: string | null): void
}

export let readSheetSnapshot: <T>(
  host: MaterialState | undefined,
  key: string
) => T | null

export let openSheetSnapshot: <T>(
  host: MaterialState | undefined,
  key: string
) => {
  restored: T | null
  save(value: T | null): void
}

export function bindRestoration(host: {
  readSheetSnapshot: typeof readSheetSnapshot
  openSheetSnapshot: typeof openSheetSnapshot
}) {
  ;({ readSheetSnapshot, openSheetSnapshot } = host)
}
