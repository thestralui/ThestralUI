import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const palette: typeof import('./ControlPaletteBrowser')
const load = browserCase('./ControlPaletteBrowser.tsx', 'palette')

for (const scheme of ['light', 'dark'] as const) {
  test(`the calendar, wheel and page dots use the ${scheme} app colors`, async ({
    page,
  }) => {
    await load(page)
    await page.evaluate((scheme) => palette.render(scheme), scheme)
    const light = scheme === 'light'
    const ink = light ? 'rgb(21, 41, 67)' : 'rgb(241, 247, 255)'
    const paper = light ? 'rgb(248, 244, 236)' : 'rgb(20, 38, 61)'
    const accent = light ? 'rgb(21, 89, 66)' : 'rgb(131, 232, 186)'
    const onAccent = light ? 'rgb(246, 255, 248)' : 'rgb(10, 48, 36)'
    const calendar = page.getByRole('group', { name: 'Departure' })
    await expect(calendar.locator('.month strong')).toHaveCSS('color', ink)
    const day = calendar.getByRole('button', { pressed: true })
    await expect(day).toHaveCSS('color', onAccent)
    await expect(day).toHaveCSS('background-color', accent)
    const wheel = page.getByRole('listbox', { name: 'Station' })
    await expect(wheel).toHaveCSS('color', ink)
    const selected = wheel.locator('option:checked')
    await expect(selected).toHaveCSS('color', onAccent)
    await expect(selected).toHaveCSS('background-color', accent)
    const mark = page.locator('[data-page-index="2"] > *')
    await expect(mark).toHaveCSS('background-color', paper)
    await expect(page.locator('[data-page-index="1"] > *')).not.toHaveCSS(
      'background-color',
      paper
    )
  })
}
