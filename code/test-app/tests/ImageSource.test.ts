import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const pictures: typeof import('./ImageSourceBrowser')
const load = browserCase('./ImageSourceBrowser.tsx', 'pictures')

test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => pictures.show())
  await expect
    .poll(() => page.evaluate(() => pictures.events))
    .toEqual(expect.arrayContaining(['load', 'error']))
})

test('size methods read dimensions and complete both request forms', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { Image, photo } = pictures
    const calls: number[][] = []
    Image.getSize(photo, (w, h) => calls.push([w, h]))
    Image.getSizeWithHeaders(photo, {}, (w, h) => calls.push([w, h]))
    const size = await Image.getSize(photo)
    const headers = await Image.getSizeWithHeaders(photo, {})
    await new Promise((resolve) => {
      requestAnimationFrame(resolve)
    })
    return { size, headers, calls }
  })
  const dimensions = { width: 32, height: 16 }
  expect(result).toEqual({
    size: dimensions,
    headers: dimensions,
    calls: [
      [32, 16],
      [32, 16],
    ],
  })
})

test('prefetch only reports successfully loaded images as cached', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { Image, photo } = pictures
    const ok = await Image.prefetch(photo)
    const bad = await Image.prefetchWithMetadata('data:image/png;base64,Zg==', 'cover')
    const cache = await Image.queryCache([photo, 'data:image/png;base64,Zg=='])
    return { ok, bad, entries: Object.keys(cache || {}), photo }
  })
  expect(result).toEqual({
    ok: true,
    bad: false,
    entries: [result.photo],
    photo: result.photo,
  })
})

test('the avatar fallback is unobstructed after a failed request', async ({ page }) => {
  await expect(page.getByText('JM')).toBeVisible()
  await expect(page.locator('#broken')).toBeHidden()
})

test('unresolved native asset numbers never become relative requests', async ({
  page,
}) => {
  expect(await page.locator('#asset').getAttribute('src')).toBeNull()
})

test('an inactive image stays hidden', async ({ page }) => {
  await expect(page.locator('#inactive')).toBeHidden()
})

test('success and error both finish the image lifecycle once', async ({ page }) => {
  const events = await page.evaluate(() => pictures.events)
  expect(events.filter((e) => e.startsWith('error'))).toEqual(['error', 'error-end'])
  expect(events.filter((e) => e.startsWith('load'))).toEqual(['load', 'load-end'])
})

test('legacy sources populate the actual image request', async ({ page }) => {
  expect(
    await page.locator('#legacy').evaluate((e) => (e as HTMLImageElement).naturalWidth)
  ).toBe(32)
})

test('the legacy image sizing mode controls browser fitting', async ({ page }) => {
  await expect(page.locator('#fit')).toHaveCSS('object-fit', 'contain')
})

test('custom image adapters receive browser hints and image maps', async ({ page }) => {
  expect(
    await page
      .locator('#adapter')
      .evaluate((e) =>
        ['loading', 'decoding', 'sizes', 'usemap'].map((a) => e.getAttribute(a))
      )
  ).toEqual(['lazy', 'async', '40px', '#preview'])
})

test('small photo actions respond across their entire target', async ({ page }) => {
  const photo = page.locator('#photo')
  const box = (await photo.boundingBox())!
  for (const x of [-11, 11])
    for (const y of [-11, 11]) {
      await page.mouse.click(box.x + box.width / 2 + x, box.y + box.height / 2 + y)
    }
  expect(
    await page.evaluate(() => pictures.events.filter((e) => e === 'press').length)
  ).toBe(4)
})

test('selected photos have a painted marker in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const photo = page.locator('#photo')
  const selected = await photo.screenshot()
  await photo.evaluate((e) => e.setAttribute('aria-pressed', 'false'))
  expect(await photo.screenshot()).not.toEqual(selected)
})
