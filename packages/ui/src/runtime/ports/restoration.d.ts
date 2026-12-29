import type { SheetRestoration } from '../../../../contracts/src/system-ui/presentations'

type MaterialState = Partial<SheetRestoration> & {
  writeSheetState?(key: string, value: string | null): void
}
export function readSheetSnapshot<T>(
  host: MaterialState | undefined,
  key: string
): T | null
export function openSheetSnapshot<T>(
  host: MaterialState | undefined,
  key: string
): {
  restored: T | null
  save(value: T | null): void
}
