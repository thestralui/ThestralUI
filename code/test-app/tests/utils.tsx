import { expect, type Locator } from '@playwright/test'

// Firefox and WebKit keep CSS properties on CSSStyleDeclaration.prototype, so a computed
// style returned from evaluate arrives without them. Copy the values out in the page.
// Self-contained: Playwright serializes it into the page.
export function computedStyle(el: Element) {
  const style = getComputedStyle(el)
  const values: Record<string, string> = {}
  for (const name in style) {
    const value = (style as any)[name]
    if (typeof value === 'string') values[name] = value
  }
  return values as unknown as CSSStyleDeclaration
}

export async function getStyles(locator: Locator) {
  return await locator.evaluate(computedStyle)
}

type InteractionOpts = {
  delay?: number
}

export async function whilePressed<A>(
  locator: Locator,
  cb: () => Promise<A>,
  _opts?: InteractionOpts
) {
  // use explicit mouse.down/up instead of click({ delay }) for reliable
  // pressed state testing - click timing is imprecise on slow CI
  const box = await locator.boundingBox()
  if (!box) throw new Error('Element not visible')
  const page = locator.page()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.waitForTimeout(150)
  const res = await cb()
  await page.mouse.up()
  return res
}

export async function whileHovered<A>(locator: Locator, cb: () => Promise<A>) {
  await locator.hover({
    force: true,
  })
  return await cb()
}

export async function getPressStyle(locator: Locator, opts?: InteractionOpts) {
  return await whilePressed(
    locator,
    async () => {
      return await getStyles(locator)
    },
    opts
  )
}

export async function getHoverStyle(locator: Locator) {
  return await whileHovered(locator, async () => {
    return await getStyles(locator)
  })
}

// a moving element sampled per rAF: distance between consecutive samples cannot
// tell a teleport from a delayed callback, and CI runs several browser projects
// at once. velocity keeps the original 150px-per-60Hz-frame boundary without
// depending on the frame rate the runner actually delivered.
//
// this metric is not just guarding against a hypothetical. it caught a real
// spring stepped with a negative time delta on a loaded runner, which put the
// tooltip at translate -33,554,430px for a frame; see the clock guard in
// animations-reanimated's applyAnimation. TooltipStarvedFrames reproduces that
// starvation on demand with cpu throttling.
const NOMINAL_FRAME_MS = 1000 / 60
export const TELEPORT_VELOCITY = 150 / NOMINAL_FRAME_MS

export type PositionSample = { at: number; tx: number }

export function getMaxPositionVelocity(samples: PositionSample[]) {
  let maxVelocity = 0
  for (let i = 1; i < samples.length; i++) {
    const elapsed = samples[i].at - samples[i - 1].at
    if (elapsed > 0) {
      maxVelocity = Math.max(
        maxVelocity,
        Math.abs(samples[i].tx - samples[i - 1].tx) / elapsed
      )
    }
  }
  return maxVelocity
}

export function expectNoTeleport(samples: PositionSample[]) {
  expect(samples.length).toBeGreaterThan(1)

  // negative control: the metric must still reject the 150px-in-one-frame jump
  // these regression tests were written to catch
  expect(
    getMaxPositionVelocity([
      { at: 0, tx: 0 },
      { at: NOMINAL_FRAME_MS, tx: 151 },
    ])
  ).toBeGreaterThan(TELEPORT_VELOCITY)

  const maxVelocity = getMaxPositionVelocity(samples)
  expect(maxVelocity, `tooltip moved at ${maxVelocity.toFixed(2)}px/ms`).toBeLessThan(
    TELEPORT_VELOCITY
  )
}

// Follow the card itself while the compositor moves it independently of page JavaScript.
export async function measurePaintedHorizontalMove(
  target: Locator,
  move: () => Promise<void>
) {
  const page = target.page()
  const marker = await target.evaluateHandle((element) => {
    const marker = document.createElement('span')
    marker.setAttribute('aria-hidden', 'true')
    marker.style.cssText = `
      position: absolute; left: ${-element.clientLeft}px; top: 50%; width: 6px;
      height: 8px; background: #f0f; pointer-events: none; z-index: 5`
    element.appendChild(marker)
    return marker
  })
  const start = await target.evaluate(async (element) => {
    // Present the new mark before asking for the first image.
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return element.getBoundingClientRect().left
  })

  const viewport = page.viewportSize()!
  const frames: Buffer[] = []
  let recording = true
  await page.screencast.start({
    size: viewport,
    fps: 60,
    quality: 90,
    onFrame: ({ data }) => {
      if (recording) frames.push(data)
    },
  })
  try {
    await expect.poll(() => frames.length).toBeGreaterThan(0)
    await move()
  } finally {
    recording = false
    await page.screencast.stop()
    await marker.evaluate((element) => element.remove())
  }

  const end = await target.evaluate((element) => element.getBoundingClientRect().left)
  const positions = await page.evaluate(
    async ({ pictures, viewport }) => {
      const image = new Image()
      // Preserve each horizontal pixel. The eight-pixel mark spans at least two rows.
      const canvas = new OffscreenCanvas(viewport.width, Math.ceil(viewport.height / 4))
      const context = canvas.getContext('2d', { willReadFrequently: true })!
      context.imageSmoothingEnabled = false
      const result: number[] = []
      for (const picture of pictures) {
        image.src = `data:image/jpeg;base64,${picture}`
        await image.decode()
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
        let first = canvas.width
        let last = -1
        for (let i = 0; i < data.length; i += 4) {
          const green = data[i + 1]
          if (data[i] - green > 100 && data[i + 2] - green > 100) {
            const x = (i / 4) % canvas.width
            first = Math.min(first, x)
            last = Math.max(last, x)
          }
        }
        if (last < first || last - first > 8) {
          throw new Error('Expected one painted card edge in the captured frame')
        }
        result.push(first)
      }
      return result
    },
    { pictures: frames.map((frame) => frame.toString('base64')), viewport }
  )

  expect(positions[0]).toBeCloseTo(start, 0)
  expect(positions.at(-1)).toBeCloseTo(end, 0)
  const xDiff = Math.abs(end - start)
  const min = Math.min(start, end) + xDiff * 0.15
  const max = Math.max(start, end) - xDiff * 0.15
  const intermediatePositions = [...new Set(positions.filter((x) => x > min && x < max))]
  return { posA: { x: start }, posB: { x: end }, positions, xDiff, intermediatePositions }
}
