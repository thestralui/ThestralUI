import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('Core press boundary preserves both direction providers and the control symbol', async ({
  page,
}) => {
  await setupPage(page, { name: 'CoreProviderFixture', type: 'useCase' })
  const row = page.locator('[data-testid="reading-directions"]')
  await expect(row.getByText('rtl')).toBeVisible()
  await expect(row.getByText('ltr')).toBeVisible()
  await expect(row.locator(':scope > *')).toHaveCount(3)
})

test('ListItem parts retain their text and icon inside a surface', async ({ page }) => {
  await setupPage(page, { name: 'ListItemSurfaceFixture', type: 'useCase' })
  const row = page.locator('[data-testid="receipt"]')
  for (const value of ['Receipt', 'Paid', 'Order 712'])
    await expect(row.getByText(value)).toBeVisible()
  await expect(row.locator('svg')).toHaveCount(1)
})

test('Tailwind View and Text keep body content and layout in stacks', async ({
  page,
}) => {
  await setupPage(page, { name: 'TailwindViewTextFixture', type: 'useCase' })
  const row = page.locator('[data-testid="reading-pane"]')
  await expect(row).toHaveCSS('flex-direction', 'row')
  await expect(row.getByText('New message')).toHaveCSS('font-weight', '700')
})

test('Glass readings update the gauge label without losing the backdrop', async ({
  page,
}) => {
  await setupPage(page, { name: 'GlassReadingsFixture', type: 'useCase' })
  await expect(page.getByText('Garden humidity')).toBeVisible()
  await page.getByRole('textbox', { name: 'Room' }).fill('Kitchen')
  await expect(page.getByText('Kitchen humidity')).toBeVisible()
  await expect(page.getByText('Measurements')).toBeVisible()
  await expect(page.getByText('Location')).toBeVisible()
})

test('Theme persistence exposes the forced preference to descendants', async ({
  page,
}) => {
  await setupPage(page, { name: 'ThemePersistenceFixture', type: 'useCase' })
  await expect(page.getByText('dark preview')).toBeVisible()
  await page.getByRole('button', { name: 'Save dark theme' }).click()
  expect(await page.evaluate(() => localStorage.getItem('preview-theme'))).toBe('dark')
  await expect(page.locator('html')).toHaveAttribute('data-preview', 'dark')
})

test('Native portal fallback keeps inline menu context without an adapter', async ({
  page,
}) => {
  await setupPage(page, { name: 'NativePortalMenuFixture', type: 'useCase' })
  await expect(page.getByText('Menu available')).toBeVisible()
  await expect(page.getByText('Teleported menu')).toHaveCount(0)
})

test('SystemPresentation leaves the sheet host alone on web', async ({ page }) => {
  await setupPage(page, { name: 'SheetPresentationFixture', type: 'useCase' })
  await expect(page.getByText('Sheet host')).toBeVisible()
  await expect(page.getByText('Native sheet contents')).toHaveCount(0)
})

test('Accordion trigger and content subpath bindings share the open item', async ({
  page,
}) => {
  await setupPage(page, { name: 'AccordionFixture', type: 'useCase' })
  const trigger = page.getByRole('button', { name: 'Inspection details' })
  const content = page.getByText('Panel contents are visible.', { exact: false })
  await expect(content).toHaveCount(0)
  await trigger.click()
  await expect(content).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await trigger.click()
  await expect(content).toHaveCount(0)
})

test('Native View and Text retain their children in the browser host for stacks', async ({
  page,
}) => {
  await setupPage(page, { name: 'NativeViewTextFixture', type: 'useCase' })
  await expect(
    page.locator('[data-testid="native-stacks"]').getByText('Native host')
  ).toBeVisible()
})
