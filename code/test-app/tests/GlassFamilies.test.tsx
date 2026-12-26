import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('Glass actions share the bookmark state and expose the station dialog', async ({
  page,
}) => {
  await setupPage(page, { name: 'GlassActionsFixture', type: 'useCase' })
  await page.getByRole('button', { name: 'Day route' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Day route' })).toBeChecked()
  const night = page.getByRole('menuitemradio', { name: 'Night route' })
  await expect(night).not.toBeChecked()
  await night.click()
  await expect(page.getByRole('button', { name: 'Night route' })).toBeVisible()
  await page.getByRole('button', { name: 'Stop actions' }).click()
  await page.getByRole('menuitem', { name: 'Bookmark stop' }).click()
  await expect(page.getByRole('button', { name: 'Bookmarked' })).toBeVisible()
  await page.getByText('Central station', { exact: true }).click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Remove bookmark' }).click()
  const selection = page.getByText('Platform 3', { exact: true })
  await expect(selection).toHaveCSS('user-select', 'text')
  await selection.click({ button: 'right' })
  await expect(page.getByRole('menuitem', { name: 'Copy' })).toBeVisible()
  await page.getByRole('menuitem', { name: 'Bookmark stop' }).click()
  await page.getByRole('button', { name: 'Bookmarked' }).click()
  await page.getByRole('button', { name: 'All stops' }).click()
  await expect(page.getByRole('button', { name: 'Bookmarked' })).toBeVisible()
  await page.keyboard.press('Control+b')
  await expect(page.getByRole('button', { name: 'All stops' })).toBeVisible()
  await page.getByRole('button', { name: 'Station details' }).click()
  await expect(page.getByText('The east entrance is step-free.')).toBeVisible()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByText('The east entrance is step-free.')).toHaveCount(0)
})

test('Glass trip controls update progress and expose the guide and pass', async ({
  page,
}) => {
  await setupPage(page, { name: 'GlassTripFixture', type: 'useCase' })
  const indicator = page.getByRole('slider', { name: 'Trip stop' })
  await indicator.press('ArrowRight')
  await expect(indicator).toHaveAttribute('aria-valuenow', '2')
  await expect(page.getByRole('meter', { name: 'Trip progress' })).toHaveAttribute(
    'aria-valuenow',
    '1'
  )
  await expect(page.getByRole('figure', { name: 'Walk times' })).toBeVisible()
  await expect(
    page
      .frameLocator('iframe[title="Trip guide"]')
      .getByRole('heading', { name: 'Walking directions' })
  ).toBeVisible()
  await page.getByRole('button', { name: 'Show transit pass' }).click()
  await expect(page.getByText('Transit pass for the day route')).toBeVisible()
})
