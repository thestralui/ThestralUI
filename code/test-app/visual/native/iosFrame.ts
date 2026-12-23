import { execFileSync } from 'node:child_process'
import { readFileSync, renameSync, rmSync } from 'node:fs'
import { setTimeout as settle } from 'node:timers/promises'
import { PNG } from 'pngjs'
import { dimensions } from './config'

// iPhone 17, iOS 26.2, standard Dynamic Type. Readiness is a property of the
// entire frame. Never modify a screenshot to remove the launch UI or cursor.
export function pendingIOSFrame(frame: PNG, config: string, name: string) {
  const { width, height, data } = frame
  if (width !== dimensions.ios.width || height !== dimensions.ios.height)
    throw Error('Unexpected iPhone screenshot dimensions')
  const rgb = (x: number, y: number) => data.readUInt32BE(4 * (width * y + x)) >>> 8
  const brightness = (x: number, y: number) => {
    const color = rgb(x, y)
    return (color >> 16) + ((color >> 8) & 255) + (color & 255)
  }
  // The island can reappear even several seconds after the launch animation.
  let island = true
  for (let x = 470; x < 738 && island; x++) island = rgb(x, 96) === 0
  if (island) return 'Dynamic Island'

  // The pill has opposing horizontal edges along its entire straight section.
  // The content below it may be a gradient, a material, or a software keyboard.
  let home = true
  const edge = (x: number, y: number) => brightness(x, y) - brightness(x, y - 1)
  for (let x = 400; x < 806 && home; x++) home = edge(x, 2583) * edge(x, 2598) < 0
  if (home) return 'home indicator'

  const glass = config === 'ios-glass'
  let caret: [number, number, number]
  if (name === 'NavigationSearchField') caret = glass ? [167, 244, 307] : [142, 215, 278]
  else if (name === 'AlertTextField') caret = glass ? [213, 871, 937] : [265, 948, 999]
  else return
  // Follow the opaque interior along its full length, excluding rounded
  // corners from the readiness signal only. The diff includes every pixel.
  const [left, top, bottom] = caret
  const middle = Math.ceil((top + bottom) / 2)
  for (let y = top; y <= bottom; y++) {
    const inset = y === middle ? 0 : 1
    for (let x = left + inset; x < left + 6 - inset; x++) {
      if (rgb(x, y) !== 0x426bf2) return 'opaque caret'
    }
  }
}

export async function captureIOSFrame(
  serial: string,
  config: string,
  name: string,
  destination: string,
  resume?: () => Promise<void>
) {
  const temporary = destination + '.pending.png'
  let reason
  let homeFrames = 0
  try {
    for (let attempt = 0; attempt < 20; attempt++) {
      execFileSync('xcrun', [
        'simctl',
        'io',
        serial,
        'screenshot',
        '--type=png',
        temporary,
      ])
      reason = pendingIOSFrame(PNG.sync.read(readFileSync(temporary)), config, name)
      if (!reason) {
        renameSync(temporary, destination)
        return
      }
      // Sometimes SpringBoard leaves the pill in a partially faded state.
      // Repeat the foreground transition, keeping the original frame checks.
      homeFrames = reason === 'home indicator' ? homeFrames + 1 : 0
      if (resume && homeFrames === 4 && attempt < 16) {
        homeFrames = 0
        await resume()
      }
      // Vary the interval so repeated captures cannot lock to the blink period.
      await settle(90 + 45 * (attempt % 5))
    }
    throw Error(`${config} ${name} did not settle while waiting for ${reason}`)
  } finally {
    rmSync(temporary, { force: true })
  }
}
