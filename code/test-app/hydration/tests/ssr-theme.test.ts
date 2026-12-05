import { expect } from '@playwright/test'
import { test } from './fixture'

const paint = {
  light: {
    'background-color': 'rgb(250, 249, 251)',
    'box-shadow': 'rgb(186, 183, 195) 0px 4px 8px 0px',
  },
  dark: {
    'background-color': 'rgb(28, 27, 30)',
    'box-shadow': 'rgb(255, 0, 0) 0px 2px 4px 0px',
  },
} as const
for (const theme of ['light', 'dark'] as const) {
  test(`${theme} tokens paint on the server and respond to the hydrated theme switch`, async ({
    page,
    openServerPage,
  }) => {
    const hydrate = await openServerPage(`/${theme}`)
    const swatch = page.getByTestId('swatch')
    for (const [prop, value] of Object.entries(paint[theme])) {
      await expect(swatch).toHaveCSS(prop, value)
    }
    await hydrate()
    for (const [prop, value] of Object.entries(paint[theme])) {
      await expect(swatch).toHaveCSS(prop, value)
    }
    await page.getByRole('button', { name: 'Toggle theme' }).click()
    for (const [prop, value] of Object.entries(
      paint[theme === 'light' ? 'dark' : 'light']
    )) {
      await expect(swatch).toHaveCSS(prop, value)
    }
  })
}
