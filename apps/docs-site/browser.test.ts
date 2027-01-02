import { readdirSync } from 'node:fs'
import { expect, test as base } from '@playwright/test'

const test = base.extend({
  page: async ({ page, baseURL }, runTest) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (/^https?:$/.test(url.protocol) && url.origin !== baseURL)
        errors.push('External request ' + url.href)
    })
    await runTest(page)
    expect(errors).toEqual([])
  },
})

test('phone example fits a narrow preview after changing regions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/components/phone-field/')
  const preview = page.locator('#live-example')
  await preview.getByRole('textbox', { name: 'Mobile number' }).fill('+44 20 7946 0958')
  await expect(preview).toContainText('International value +442079460958')
  expect(await preview.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(
    true
  )
})

test('shipment example submits directly from an edited currency', async ({ page }) => {
  await page.goto('/components/number-field/')
  const preview = page.locator('#live-example')
  await preview.getByRole('textbox', { name: 'Weight (kg)' }).fill('2.75')
  await preview.getByRole('textbox', { name: 'Insured value (INR)' }).fill('25.80')
  await preview.getByRole('button', { name: 'Review shipment' }).click()
  await expect(preview).toContainText('2.75 kg insured for INR 25.80')
})

const contracts = new URL('../../docs/components/public/', import.meta.url)
for (const id of readdirSync(contracts)) {
  test(id + ' renders its live example', async ({ page }) => {
    await page.goto('/components/' + id + '/')
    const preview = page.locator('#live-example')
    await expect(preview.locator('noscript')).toHaveCount(0)
    await expect.poll(() => preview.ariaSnapshot()).toMatch(/\S/)
  })
}

test('a narrow invoice preview follows color preference without losing selection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/components/data-table/')
  const preview = page.locator('#live-example')
  const selected = preview.getByText('Selected for export: 1')
  await preview.getByRole('checkbox', { name: /A-18/ }).click()
  await expect(selected).toBeVisible()
  const color = () => selected.evaluate((text) => getComputedStyle(text).color)
  const light = await color()
  const fits = () => preview.evaluate((box) => box.scrollWidth <= box.clientWidth)
  await expect.poll(fits).toBe(true)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(preview).toHaveCSS('color-scheme', 'dark')
  await expect.poll(color).not.toBe(light)
  await expect(selected).toBeVisible()
  await expect.poll(fits).toBe(true)
})

test('only pages with the rich text editor load its stylesheet', async ({ page }) => {
  const sheet = page.locator(
    'link[rel="stylesheet"][href="/assets/examples/rich-text.css"]'
  )
  for (const route of ['/components/rich-text/', '/docs/components/rich-text/']) {
    await page.goto(route)
    await expect(sheet).toHaveCount(1)
    await expect(page.locator('#live-example .eti-editor')).toHaveCSS('display', 'flex')
  }
  await page.goto('/components/calendar/')
  await expect(page.locator('#live-example').getByRole('group').first()).toBeVisible()
  await expect(sheet).toHaveCount(0)
})

test('FastList recycles rows as the live reference scrolls', async ({ page }) => {
  await page.goto('/docs/components/fast-list/')
  const preview = page.locator('#live-example')
  const first = preview.getByText('Checkpoint 1', { exact: true })
  const last = preview.getByText('Checkpoint 64', { exact: true })
  await preview.getByRole('list', { name: 'Route checkpoints' }).scrollIntoViewIfNeeded()
  await expect(first).toBeVisible()
  await expect(last).toHaveCount(0)
  await first.hover()
  await page.mouse.wheel(0, 6000)
  await expect(last).toBeInViewport()
})

test('horizontal RTL exposes every checkpoint while scrolling left', async ({ page }) => {
  await page.goto('/docs/components/fast-list/')
  const preview = page.locator('#live-example')
  await preview.getByRole('button', { name: 'Show right-to-left route' }).click()
  const checkpoint = (number: number) =>
    preview.getByRole('listitem', { name: 'Checkpoint ' + number, exact: true })
  const first = checkpoint(1)
  const second = checkpoint(2)
  await expect(first).toBeInViewport()
  await expect(second).toBeInViewport()
  await expect(first).toHaveAttribute('aria-posinset', '1')
  await expect(first).toHaveAttribute('aria-setsize', '64')
  const start = await first.boundingBox()
  const next = await second.boundingBox()
  const divider = await first
    .locator('xpath=following::*[@aria-hidden="true"][1]')
    .boundingBox()
  expect(next!.x + next!.width).toBeLessThanOrEqual(divider!.x)
  expect.soft(divider!.x + divider!.width).toBeLessThanOrEqual(start!.x)
  await expect(first.getByText('Checkpoint 1', { exact: true })).toHaveCSS(
    'direction',
    'rtl'
  )
  await expect(checkpoint(64)).toHaveCount(0)
  await first.hover()
  const route = preview.getByRole('list', { name: 'Route checkpoints' })
  for (let number = 2; number <= 64; number++) {
    await page.mouse.wheel(-128, 0)
    await expect(checkpoint(number)).toBeInViewport()
    await expect(checkpoint(number)).toHaveAttribute('aria-posinset', String(number))
    await expect(checkpoint(number)).toHaveAttribute('aria-setsize', '64')
    const snapshot = await route.ariaSnapshot()
    const positions = Array.from(
      snapshot.matchAll(/- listitem "Checkpoint (\d+)"/g),
      (m) => Number(m[1])
    )
    expect(positions).toContain(number)
    expect(positions).toEqual([...new Set(positions)].sort((a, b) => a - b))
  }
})

test('the AspectRatio reference changes the live frame from landscape to square', async ({
  page,
}) => {
  await page.goto('/docs/components/aspect-ratio/')
  const preview = page.locator('#live-example')
  const label = preview.getByRole('status')
  const ratio = () =>
    preview.locator('#format-preview').evaluate((frame) => {
      const { width, height } = frame.getBoundingClientRect()
      return width / height
    })
  await expect(label).toHaveText('16:9')
  await expect.poll(ratio).toBeCloseTo(16 / 9, 2)
  await preview.getByRole('button', { name: 'Switch to square' }).click()
  await expect(label).toHaveText('1:1')
  await expect.poll(ratio).toBeCloseTo(1, 2)
  await page.getByRole('link', { name: 'View the example source and prop types' }).click()
  await expect(page.locator('#example-source')).toContainText(
    "import { AspectRatio, Button, Text, YStack } from 'thestralui'"
  )
  await expect(page.locator('#live-example').getByRole('status')).toHaveText('16:9')
})

test('desktop navigation filters and opens component pages', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByText('Components').click()
  const nav = page.getByRole('navigation', { name: 'Documentation index' })
  const search = nav.getByRole('searchbox', { name: 'Find a page' })
  await search.fill('unknown-page-123')
  await expect(nav.getByRole('status')).toHaveText('No matching pages.')
  await search.fill('dialog')
  await expect(nav.locator('a[href="/components/button/"]')).toBeHidden()
  await nav.locator('a[href="/components/dialog/"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dialog')
})

test('mobile navigation opens on demand and closes after following a link', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/components/')
  const nav = page.getByRole('navigation', { name: 'Documentation index' })
  await expect(nav).toBeHidden()
  await page.getByText('Browse documentation', { exact: true }).click()
  await nav.getByRole('searchbox').fill('button')
  await nav.locator('a[href="/components/button/"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button')
  await expect(nav).toBeHidden()
})

test('button counts presses and copies its displayed source', async ({
  page,
  browserName,
}) => {
  // Headless Chromium denies clipboard writes that desktop Chrome allows after a click.
  if (browserName === 'chromium')
    await page.context().grantPermissions(['clipboard-write'])
  await page.goto('/components/button/')
  const preview = page.locator('#live-example')
  await preview.getByRole('button', { name: 'Record sighting' }).click()
  await expect(preview.getByRole('status')).toHaveText('Sightings recorded: 1')

  const source = await page.locator('#example-source').innerText()
  await page.getByRole('button', { name: 'Copy code' }).click()
  await expect(page.locator('#copy-status')).toHaveText('Example copied.')
  // Paste through a trusted keyboard gesture across browser engines.
  await page.evaluate(() => {
    const input = document.createElement('textarea')
    document.body.append(input)
    input.focus()
  })
  await page.keyboard.press('ControlOrMeta+v')
  await expect(page.getByRole('textbox')).toHaveValue(source)
})

test('dialog opens with a name and returns to its trigger', async ({ page }) => {
  await page.goto('/components/dialog/')
  const trigger = page.getByRole('button', { name: 'Read route briefing' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'River crossing' })
  await dialog.getByRole('button', { name: 'Back to map' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('the Badge reference and catalog demonstrate count overflow', async ({ page }) => {
  for (const route of ['/docs/components/badge/', '/components/badge/']) {
    await page.goto(route)
    const preview = page.locator('#live-example')
    await expect(preview.getByRole('status', { name: '99 unread messages' })).toHaveText(
      '99'
    )
    await preview.getByRole('button', { name: 'Add message' }).click()
    await expect(preview.getByRole('status', { name: '100 unread messages' })).toHaveText(
      '99+'
    )
  }
})

test('breadcrumbs reference opens its overflow and links to the catalog example', async ({
  page,
}) => {
  await page.goto('/docs/components/breadcrumbs/')
  const trail = page.getByRole('navigation', { name: 'Component location' })
  await expect(trail.locator('[aria-current="page"]')).toHaveText('Breadcrumbs')
  const more = trail.getByRole('button', { name: 'Show more pages' })
  await more.click()
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('menuitem', { name: 'Documentation' })).toHaveAttribute(
    'href',
    '/docs/'
  )
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'View the example source' }).click()
  await expect(page).toHaveURL(/\/components\/breadcrumbs\/#usage$/)
  await expect(page.locator('#example-source')).toContainText(
    "import { Breadcrumbs } from 'thestralui'"
  )
  await expect(trail).toBeVisible()
})

test('empty wraps large text in RTL and its action works from the keyboard', async ({
  page,
}) => {
  await page.goto('/docs/components/empty/')
  const preview = page.locator('#live-example')
  const group = preview.getByRole('group', { name: 'No matching trails' })
  await expect(group).toBeVisible()
  await preview.evaluate((element) => {
    element.setAttribute('dir', 'rtl')
    element.style.inlineSize = '14rem'
    element.tabIndex = -1
  })
  await page.addStyleTag({
    content:
      '#live-example :is(h2, p) { font-size: 2rem !important; line-height: 1.3 !important; }',
  })
  await expect(group).toHaveCSS('direction', 'rtl')
  await expect(group).toHaveCSS('align-items', 'center')
  const description = group.getByText(
    'Clear the distance filter to see every trail in this guide.'
  )
  const lines = await description.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size
  })
  expect(lines).toBeGreaterThan(1)
  expect(
    await group.evaluate((element) => element.scrollWidth <= element.clientWidth)
  ).toBe(true)
  expect(
    await preview.evaluate((element) => element.scrollWidth <= element.clientWidth)
  ).toBe(true)
  await preview.focus()
  await page.keyboard.press('Tab')
  await expect(group.getByRole('button', { name: 'Clear filter' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(preview.getByText('Cedar Loop · 4 km')).toBeVisible()
})

test('alert reference lets the reader retry and dismiss a sync warning', async ({
  page,
}) => {
  await page.goto('/docs/components/alert/')
  const preview = page.locator('#live-example')
  await expect(preview.getByRole('alert')).toContainText('Sync paused')
  await preview.getByRole('button', { name: 'Retry sync' }).click()
  await expect(preview.getByRole('status')).toContainText('Draft saved')
  await preview.getByRole('button', { name: 'Dismiss sync update' }).click()
  await expect(preview.getByRole('status')).toHaveCount(0)
  await preview.getByRole('button', { name: 'Show sync warning' }).click()
  await expect(preview.getByRole('alert')).toContainText('Sync paused')
  await page.getByRole('link', { name: 'View the sync warning example source' }).click()
  await expect(page.locator('#example-source')).toContainText(
    "import { Alert, Button } from 'thestralui'"
  )
  await expect(preview.getByRole('alert')).toContainText('Sync paused')
})

test('kbd reference renders a shortcut and a literal key', async ({ page }) => {
  await page.goto('/docs/components/kbd/')
  const keys = page.locator('#live-example kbd')
  await expect(keys).toHaveCount(2)
  await expect(keys.first().locator('[aria-hidden="true"]')).toHaveText(/^(⌘K|Ctrl\+K)$/)
  await expect.poll(() => keys.first().ariaSnapshot()).toMatch(/(Command|Control) \+ K/)
  await expect(keys.last()).toHaveText('Escape')
})
