import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { PNG } from 'pngjs'

export type Mask = { x: number; y: number; width: number; height: number; reason: string }

export const channelTolerance = 8
const maxChangedShare = 0.0001

export function compareScreenshots(
  expectedPath: string,
  actualPath: string,
  diffPath: string,
  masks: readonly Mask[] = [],
  exact = false
) {
  const tolerance = exact ? 0 : channelTolerance
  const reference = readFileSync(expectedPath)
  const captured = readFileSync(actualPath)
  const expected = PNG.sync.read(reference)
  if (!masks.length && captured.equals(reference)) {
    rmSync(diffPath, { force: true })
    return { changed: 0, total: expected.width * expected.height, passed: true }
  }
  const actual = PNG.sync.read(captured)
  const width = Math.max(expected.width, actual.width)
  const height = Math.max(expected.height, actual.height)
  const sameSize = expected.width === actual.width && expected.height === actual.height
  const diff = new PNG({ width, height })

  // Mark ignored pixels before counting so overlapping rectangles are excluded once.
  for (const mask of masks) {
    const { x, y, width: w, height: h } = mask
    if (
      !mask.reason.trim() ||
      ![x, y, w, h].every(Number.isInteger) ||
      x < 0 ||
      y < 0 ||
      w <= 0 ||
      h <= 0 ||
      x + w > expected.width ||
      y + h > expected.height
    ) {
      throw Error(`Invalid native visual mask: ${JSON.stringify(mask)}`)
    }
    for (let row = y; row < y + h; row++) {
      const start = (row * width + x) * 4
      diff.data.fill(255, start, start + w * 4)
    }
  }

  let total = 0
  let changed = 0
  const a = expected.data
  const b = actual.data
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (diff.data[i + 3]) continue
      total++
      const j = (y * expected.width + x) * 4
      const k = (y * actual.width + x) * 4
      if (
        x >= expected.width ||
        x >= actual.width ||
        y >= expected.height ||
        y >= actual.height ||
        Math.abs(a[j] - b[k]) > tolerance ||
        Math.abs(a[j + 1] - b[k + 1]) > tolerance ||
        Math.abs(a[j + 2] - b[k + 2]) > tolerance ||
        Math.abs(a[j + 3] - b[k + 3]) > tolerance
      ) {
        changed++
        diff.data.writeUInt32BE(0xff0055ff, i)
      } else {
        // Leave a faint grayscale reference behind the highlighted differences.
        const gray = 128 + Math.floor((a[j] + a[j + 1] + a[j + 2]) / 6)
        diff.data[i] = diff.data[i + 1] = diff.data[i + 2] = gray
        diff.data[i + 3] = 255
      }
    }
  }
  if (!total) throw Error('Native visual masks cover the entire screenshot')
  const passed = sameSize && (exact ? changed === 0 : changed / total <= maxChangedShare)
  if (passed) {
    rmSync(diffPath, { force: true })
  } else {
    mkdirSync(dirname(diffPath), { recursive: true })
    writeFileSync(diffPath, PNG.sync.write(diff))
  }
  return { changed, total, passed }
}
