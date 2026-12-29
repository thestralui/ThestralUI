import type { SheetRestoration } from '../../../../contracts/src/system-ui/presentations'

type MaterialState = Partial<SheetRestoration> & {
  writeSheetState?(key: string, value: string | null): void
}

export function readSheetSnapshot<T>(
  host: MaterialState | undefined,
  key: string
): T | null {
  const data = host?.readSheetState?.(key)
  if (!data) return null
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

export function openSheetSnapshot<T>(host: MaterialState | undefined, key: string) {
  const restored = readSheetSnapshot<T>(host, key)
  // React can unmount a surface after its replacement activity becomes current.
  // Bind edits and cleanup to the original task owner.
  const owner = host?.sheetStateOwner?.()
  return {
    restored,
    save(value: T | null) {
      const data = value === null ? null : JSON.stringify(value)
      if (host?.writeOwnedSheetState && host.sheetStateOwner) {
        if (owner != null) host.writeOwnedSheetState(owner, key, data)
      } else {
        host?.writeSheetState?.(key, data)
      }
    },
  }
}
