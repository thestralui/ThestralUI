import { expect } from '@playwright/test'
import { test } from './fixture'

test('motion retains the server paint on every frame while enter opacity animates', async ({
  page,
  openServerPage,
}) => {
  const hydrate = await openServerPage('/motion')
  await expect(page.getByTestId('enter')).toHaveCSS('opacity', '0')
  const frames = await page.evaluateHandle(() => {
    const steady = document.querySelector('[data-testid="steady"]')!
    const entering = document.querySelector('[data-testid="enter"]')!
    const samples: { painted: boolean; opacity: number }[] = []
    function read() {
      const a = getComputedStyle(steady)
      const b = getComputedStyle(entering)
      samples.push({
        painted:
          a.backgroundColor === 'rgb(255, 0, 0)' &&
          a.borderTopLeftRadius === '1000px' &&
          a.opacity === '1' &&
          b.backgroundColor === 'rgb(0, 128, 0)' &&
          b.borderTopLeftRadius === '1000px',
        opacity: Number(b.opacity),
      })
      if (b.opacity !== '1') requestAnimationFrame(read)
    }
    read()
    return samples
  })
  await hydrate()
  await expect.poll(() => frames.evaluate((rows) => rows.at(-1)?.opacity)).toBe(1)
  const samples = await frames.jsonValue()
  expect(samples.every((row) => row.painted)).toBe(true)
  expect(samples.some((row) => row.opacity > 0.05 && row.opacity < 0.95)).toBe(true)
})
