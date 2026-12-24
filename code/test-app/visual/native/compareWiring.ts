import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { PNG } from 'pngjs'
import { compareScreenshots } from './compare'
import { wiringSamples } from './config'

// Standalone control samples bound each channel independently. An approved
// bare host must match the entire frame, including system UI, in a single shot.
export function compareWiring(
  baselines: string,
  name: string,
  actualPath: string,
  diffPath: string,
  samples = wiringSamples(name)
) {
  const expectedPath = join(baselines, name)
  const exact = () => compareScreenshots(expectedPath, actualPath, diffPath, [], true)
  if (!samples.reference.length && !samples.bare.length) return exact()

  const expected = PNG.sync.read(readFileSync(expectedPath))
  const actual = PNG.sync.read(readFileSync(actualPath))
  const { width, height } = expected
  if (actual.width !== width || actual.height !== height) return exact()
  const readSample = (path: string) => {
    const image = PNG.sync.read(readFileSync(join(baselines, path)))
    if (image.width !== width || image.height !== height)
      throw Error('Invalid reference dimensions for ' + path)
    return image.data
  }
  const low = expected.data
  const high = Buffer.from(low)
  for (const path of samples.reference) {
    const pixels = readSample(path)
    for (let i = 0; i < pixels.length; i++) {
      low[i] = Math.min(low[i], pixels[i])
      high[i] = Math.max(high[i], pixels[i])
    }
  }

  const diff = new PNG({ width, height })
  let changed = 0
  for (let i = 0; i < actual.data.length; i += 4) {
    for (let channel = i; channel < i + 4; channel++) {
      const value = actual.data[channel]
      if (value >= low[channel] && value <= high[channel]) continue
      changed++
      diff.data.writeUInt32BE(0xff0055ff, i)
      break
    }
  }
  const total = width * height
  if (changed) {
    const bare = samples.bare.find((path) => readSample(path).equals(actual.data))
    if (!bare) {
      mkdirSync(dirname(diffPath), { recursive: true })
      writeFileSync(diffPath, PNG.sync.write(diff))
      return { changed, total, passed: false }
    }
    console.log(
      `${name}: ${changed} pixels outside the standalone range, exact match to ${bare}`
    )
  }
  rmSync(diffPath, { force: true })
  return { changed: 0, total, passed: true }
}
