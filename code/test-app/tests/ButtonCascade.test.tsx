import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const buttons: typeof import('./ButtonCascadeBrowser')
const load = browserCase('./ButtonCascadeBrowser.tsx', 'buttons')

for (const order of ['before', 'after']) {
  test(`a consumer class loaded ${order} Button rules overrides only the skin background`, async ({
    page,
  }) => {
    const override = () =>
      page.addStyleTag({ content: ':where(.action) { background: #abcdef }' })
    const action = (name: string) => page.getByRole('button', { name, exact: true })
    if (order === 'before') await override()
    await load(page)
    await page.evaluate(() => buttons.render())
    const publish = action('Publish')
    const remove = action('Delete')
    await expect(publish).toBeVisible()
    if (order === 'after') await override()

    const consumer = 'rgb(171, 205, 239)'
    await expect(publish).toHaveCSS('background-color', consumer)
    await expect(remove).toHaveCSS('background-color', consumer)
    await remove.hover()
    await expect(remove).toHaveCSS('background-color', consumer)
    await page.mouse.down()
    await expect(remove).toHaveCSS('background-color', consumer)
    await page.mouse.up()
    await expect(action('Custom')).toHaveCSS('background-color', 'rgb(18, 52, 86)')
    await expect(action('Default')).not.toHaveCSS('background-color', consumer)
  })
}

test('an unused class preserves Button variants and hover and press order', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => buttons.render())
  const remove = page.getByRole('button', { name: 'Delete' })
  const color = () => remove.evaluate((el) => getComputedStyle(el).backgroundColor)
  const normal = await color()
  await expect(page.getByRole('button', { name: 'Publish' })).not.toHaveCSS(
    'background-color',
    normal
  )
  await remove.hover()
  const hovered = await color()
  expect(hovered).not.toBe(normal)
  await page.mouse.down()
  const pressed = await color()
  expect(pressed).not.toBe(hovered)
  expect(pressed).not.toBe(normal)
  await page.mouse.up()
  await expect(remove).toHaveCSS('background-color', hovered)
})
