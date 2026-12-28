import assert from 'node:assert/strict'

export function keyboardShown(dump: string) {
  const states = [
    ...dump.matchAll(/\b(?:mInputShown|isInputViewShown\(\))=(true|false)\b/g),
  ]
  assert(states.length, 'Missing Android keyboard visibility')
  return states.some((match) => match[1] === 'true')
}

export function checkRipple(held: number, released: number, outside: number) {
  assert(
    held >= 20 && released < held / 5 && outside < 10,
    'Invalid Android ripple: ' + JSON.stringify({ held, released, outside })
  )
}

type Bitmap = { width: number; height: number; data: Uint8Array }
type Frame = { x: number; y: number; width: number; height: number }

export function measureRipple(before: Bitmap, sample: Bitmap, frame: Frame) {
  assert(
    before.width === sample.width && before.height === sample.height,
    'Capture size changed'
  )
  const left = Math.floor(frame.x),
    top = Math.floor(frame.y)
  const right = Math.ceil(frame.x + frame.width),
    bottom = Math.ceil(frame.y + frame.height)
  assert(
    left >= 0 &&
      top >= 0 &&
      right <= before.width &&
      bottom <= before.height &&
      left < right &&
      top < bottom,
    'Invalid button frame'
  )
  let inside = 0,
    outside = 0
  // Include the surrounding row and margin to detect an unbounded ripple without counting OS chrome.
  for (let y = Math.max(0, top - 12); y < Math.min(before.height, bottom + 12); y++) {
    for (let x = 0; x < before.width; x++) {
      const offset = 4 * (before.width * y + x)
      if (
        [0, 1, 2].some(
          (channel) =>
            Math.abs(before.data[offset + channel] - sample.data[offset + channel]) > 4
        )
      ) {
        if (x >= left && x < right && y >= top && y < bottom) inside++
        else outside++
      }
    }
  }
  return { inside, outside }
}
