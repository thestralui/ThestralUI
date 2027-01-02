export function fileLimit(multiple?: boolean, maxFiles?: number) {
  if (!multiple) return 1
  return maxFiles && Number.isInteger(maxFiles) && maxFiles > 0
    ? Math.min(maxFiles, 100)
    : 10
}

export function selectionError<T extends { name: string; bytes: number | null }>(
  assets: readonly T[],
  accepts: (asset: T) => boolean,
  limit: number,
  maxBytes?: number
) {
  if (!assets.length || assets.length > limit) return { code: 'count' } as const
  const type = assets.find((asset) => !accepts(asset))
  if (type) return { code: 'type', name: type.name } as const
  if (maxBytes != null) {
    const size = assets.find(
      ({ bytes }) =>
        bytes == null || !Number.isFinite(bytes) || bytes < 0 || bytes > maxBytes
    )
    if (size) return { code: 'size', name: size.name } as const
  }
}
