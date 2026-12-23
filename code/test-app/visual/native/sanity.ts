import type { PNG } from 'pngjs'
import { channelTolerance, type Mask } from './compare'

function ignoredPixels(image: PNG, masks: readonly Mask[]) {
  const ignored = new Uint8Array(image.width * image.height)
  for (const { x, y, width, height, reason } of masks) {
    if (
      !reason.trim() ||
      ![x, y, width, height].every(Number.isInteger) ||
      x < 0 ||
      y < 0 ||
      width <= 0 ||
      height <= 0 ||
      x + width > image.width ||
      y + height > image.height
    ) {
      throw Error('Invalid screenshot mask in sanity comparison')
    }
    for (let row = y; row < y + height; row++) {
      const start = row * image.width + x
      ignored.fill(1, start, start + width)
    }
  }
  return ignored
}

// Keep the iPhone pixel grid intact. For Android, match normalized pixel centers
// without interpolating colors or counting non-overlapping borders as changes.
export function measureDifference(
  glass: PNG,
  other: PNG,
  glassMasks: readonly Mask[] = [],
  otherMasks: readonly Mask[] = []
) {
  const ignoreA = ignoredPixels(glass, glassMasks)
  const ignoreB = ignoredPixels(other, otherMasks)
  const a = glass.data
  const b = other.data
  const columns = Uint32Array.from({ length: glass.width }, (_, x) =>
    Math.floor(((x + 0.5) * other.width) / glass.width)
  )
  let total = 0
  let changed = 0
  let exactChanged = 0
  for (let y = 0; y < glass.height; y++) {
    const otherRow = Math.floor(((y + 0.5) * other.height) / glass.height) * other.width
    for (let x = 0; x < glass.width; x++) {
      const i = y * glass.width + x
      const j = otherRow + columns[x]
      if (ignoreA[i] || ignoreB[j]) continue
      total++
      const offsetA = 4 * i
      const offsetB = 4 * j
      const delta = Math.max(
        Math.abs(a[offsetA] - b[offsetB]),
        Math.abs(a[offsetA + 1] - b[offsetB + 1]),
        Math.abs(a[offsetA + 2] - b[offsetB + 2]),
        Math.abs(a[offsetA + 3] - b[offsetB + 3])
      )
      if (delta > channelTolerance) changed++
      if (delta) exactChanged++
    }
  }
  if (!total) throw Error('Sanity comparison has no unmasked pixels')
  return {
    total,
    changed,
    percent: (100 * changed) / total,
    exactChanged,
    exactPercent: (100 * exactChanged) / total,
  }
}

type Difference = ReturnType<typeof measureDifference>
type SchemeResult = { compat: Difference; android: Difference }

export function summarizeDifferences(light: SchemeResult, dark: SchemeResult) {
  const average = (target: keyof SchemeResult) => ({
    percent: (light[target].percent + dark[target].percent) / 2,
    exactPercent: (light[target].exactPercent + dark[target].exactPercent) / 2,
  })
  return {
    light,
    dark,
    average: { compat: average('compat'), android: average('android') },
    belowOnePercent: light.compat.percent < 1 || dark.compat.percent < 1,
  }
}
