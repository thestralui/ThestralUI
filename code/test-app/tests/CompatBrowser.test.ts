import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const compat: typeof import('./CompatBrowser')
const load = browserCase('./CompatBrowser.tsx', 'compat')
test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => compat.show())
  await expect(page.locator('#button')).toBeAttached()
})
const interactions = (page: Page) =>
  page.evaluate(() => compat.log.filter((name) => name !== 'layout'))
test('the standalone web hosts dispatch layout and expose measurement methods', async ({
  page,
}) => {
  await expect.poll(() => page.evaluate(() => compat.log)).toContain('layout')
  expect(
    await page
      .locator('#measure')
      .evaluate((node) =>
        ['measure', 'measureInWindow', 'measureLayout'].map(
          (key) => typeof Reflect.get(node, key)
        )
      )
  ).toEqual(['function', 'function', 'function'])
})
test('spreading press handlers on View registers both halves of the press', async ({
  page,
}) => {
  await page.locator('#view').click()
  await expect.poll(() => interactions(page)).toEqual(['in', 'out', 'click'])
})
test('each responder on a shared DOM host can still negotiate', async ({ page }) => {
  await page.locator('#shared').click()
  expect(await interactions(page)).toContain('grant')
})
test('buttonless mouse movement terminates a drag after a missed release', async ({
  page,
}) => {
  const target = page.locator('#mouse')
  await target.dispatchEvent('mousedown', { button: 0, buttons: 1 })
  await target.dispatchEvent('mousemove', { buttons: 0 })
  const log = await interactions(page)
  expect(log).not.toContain('move')
  expect(log).toContain('cancel')
})
test('a touch grant can prevent the browser from scrolling', async ({ page }) => {
  expect(await page.evaluate(() => compat.gesture().blocked)).toBe(true)
})
test('touch coordinates retain zeros and identifiers remain distinct', async ({
  page,
}) => {
  expect(await page.evaluate(() => compat.gesture().samples.at(-1))).toEqual([
    0,
    0,
    [1, 21],
  ])
})
test('selection and scroll can negotiate without an active pointer', async ({ page }) => {
  await page.locator('#selection').evaluate((node) => {
    node.ownerDocument.getSelection()!.selectAllChildren(node)
    node.scrollTop = 60
  })
  await expect
    .poll(() => interactions(page))
    .toEqual(expect.arrayContaining(['select', 'scroll']))
})
test('keyboard presses and releases expose their native event', async ({ page }) => {
  await page.locator('#button').press('Enter')
  await expect
    .poll(async () => (await interactions(page)).sort())
    .toEqual(['button', 'down', 'up'])
})
test('an interrupted keyboard press cannot activate a later target', async ({ page }) => {
  await page.locator('#button').focus()
  await page.keyboard.down('Space')
  await page.locator('#other').focus()
  await page.keyboard.up('Space')
  await page.locator('#button').focus()
  await page.locator('#button').dispatchEvent('keyup', { key: 'Enter', bubbles: true })
  await expect.poll(() => interactions(page)).toEqual(['down', 'up'])
  await page.keyboard.down('Enter')
  await page.evaluate(() => compat.show(false))
  await page.keyboard.up('Enter')
  await page.evaluate(() => compat.show())
  await page.locator('#button').press('Enter')
  await expect
    .poll(async () =>
      (await interactions(page)).filter((value) => value.startsWith('button'))
    )
    .toEqual(['button'])
})
test('a mismatched activation release cancels the press on its original host', async ({
  page,
}) => {
  const button = page.locator('#button')
  await button.focus()
  await page.keyboard.down('Space')
  await button.dispatchEvent('keyup', { key: 'Enter', bubbles: true })
  await expect.poll(() => interactions(page)).toEqual(['down', 'up'])
  await page.keyboard.up('Space')
  expect(await interactions(page)).toEqual(['down', 'up'])
  await button.press('Enter')
  await expect
    .poll(async () => (await interactions(page)).slice(2).sort())
    .toEqual(['button', 'down', 'up'])
})
test('editors, modifier shortcuts and IME commits cannot press an ancestor', async ({
  page,
}) => {
  await page.locator('#edit').press('Enter')
  await page.locator('#button').press('Control+Enter')
  await page
    .locator('#button')
    .dispatchEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true })
  expect(await interactions(page)).toEqual([])
})
test('an ARIA link without href activates on Enter', async ({ page }) => {
  await page.locator('#link').press('Enter')
  await expect
    .poll(async () => (await interactions(page)).sort())
    .toEqual(['down', 'link', 'up'])
})
test('Space activates custom selection and menu roles', async ({ page }) => {
  for (const role of ['checkbox', 'radio', 'switch', 'tab', 'option', 'menuitem']) {
    await page.locator('#' + role).press('Space')
    await expect.poll(() => interactions(page)).toContain(role)
  }
})
test('the compatibility entry supplies the standard animation and interaction APIs', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => [
      typeof Reflect.get(compat.Animated, 'Value'),
      typeof Reflect.get(compat.Keyboard, 'dismiss'),
      typeof Reflect.get(compat.Linking, 'openURL'),
      typeof Reflect.get(compat.PanResponder, 'create'),
    ])
  ).toEqual(Array(4).fill('function'))
})
test('StyleSheet flattens styles and exposes the common fill and line constants', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => {
      const styles = compat.StyleSheet
      const flatten = Reflect.get(styles, 'flatten')
      return [
        typeof Reflect.get(styles, 'hairlineWidth'),
        Reflect.get(styles, 'absoluteFillObject')?.position,
        !!Reflect.get(styles, 'absoluteFill'),
        flatten?.([{ height: 5 }, null, { height: 9 }]),
      ]
    })
  ).toEqual(['number', 'absolute', true, { height: 9 }])
})
test('Dimensions observes the visual viewport until the subscription is removed', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => {
      const sizes: number[] = []
      const sub = compat.Dimensions.addEventListener('change', (v) =>
        sizes.push(v.window.height)
      )
      function resize(height: number) {
        Object.defineProperty(visualViewport, 'height', {
          value: height,
          configurable: true,
        })
        visualViewport!.dispatchEvent(new Event('resize'))
      }
      resize(240)
      sub.remove()
      resize(320)
      return sizes
    })
  ).toEqual([240])
})
test('root text size determines the window and screen font scales', async ({ page }) => {
  expect(
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '24px'
      return [
        compat.Dimensions.get('window').fontScale,
        compat.Dimensions.get('screen').fontScale,
      ]
    })
  ).toEqual([1.5, 1.5])
})
test('head ellipsis retains the end of a single-line label', async ({ page }) => {
  const label = page.locator('#truncate')
  await expect(label).toHaveCSS('direction', 'rtl')
  await expect(label).toHaveCSS('text-overflow', 'ellipsis')
})
