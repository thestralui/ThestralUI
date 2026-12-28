import { expect, test } from 'bun:test'
import { launchChromium } from './styling-and-scope-chromium'
import { parityFindings } from './styling-and-scope-css-parity.gate'
import { emit } from './styling-and-scope-output'

for (const edition of ['v5', 'v5-subtle']) {
  test(`${edition} white descendants override their shared parent under the system scheme`, async () => {
    const sheet: Parameters<typeof parityFindings>[2] = JSON.parse(
      emit('parity', edition)
    )
    const white = Object.keys(sheet.themes).filter((name) =>
      name.startsWith('light_white_')
    )
    expect(white).toHaveLength(14)
    expect(sheet.classes.light_white_Button.system).toBe(
      't_sub_theme t_white t_white_Button'
    )

    const browser = await launchChromium()
    try {
      // Keep the real stylesheet and its alias order. Check every declaration,
      // including inherited values, against the resolved runtime palettes.
      const themes = Object.fromEntries(
        Object.entries(sheet.themes).filter(([name]) =>
          /^(light|dark)(?:_white(?:_|$)|$)/.test(name)
        )
      )
      const page = await browser.newPage()
      expect(await parityFindings(page, edition, { ...sheet, themes })).toEqual([])
    } finally {
      await browser.close()
    }
  }, 30_000)
}
