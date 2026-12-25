import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { browserCase } from './mountBrowserCase'

declare const formCase: typeof import('./FormBrowser')
const load = browserCase('./FormBrowser.tsx', 'formCase')

test('Fieldset removes browser margins and padding without a separate reset', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => formCase.fieldsets())
  const plain = page.locator('#plain')
  await expect(plain).toHaveCSS('margin-inline-start', '0px')
  await expect(plain).toHaveCSS('padding-inline-start', '0px')
  await expect(plain).toHaveCSS('padding-block-start', '0px')
})

test('Fieldset includes authored padding in a full-width box with reset.css', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => formCase.fieldsets())
  await page.addStyleTag({ path: resolve(__dirname, '../../core/web/reset.css') })
  const padded = page.locator('#padded')
  await expect(padded).toHaveCSS('padding-inline-start', '24px')
  expect(await padded.evaluate((node) => node.getBoundingClientRect().width)).toBe(250)
})

test('labels preserve inline runs, text alignment and single-line ellipsis', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => formCase.captions())
  const layout = await page.evaluate(() => {
    const mixed = document.querySelector('#mixed')!
    const aligned = document.querySelector('#aligned')!
    const clipped = document.querySelector('#clipped')!
    const range = document.createRange()
    range.selectNodeContents(aligned)
    return {
      mixed: getComputedStyle(mixed).display,
      end: Math.round(range.getBoundingClientRect().right),
      edge: Math.round(aligned.getBoundingClientRect().right),
      ellipsis: getComputedStyle(clipped).textOverflow,
      clipped: clipped.clientWidth > 0 && clipped.scrollWidth > clipped.clientWidth,
    }
  })
  expect(layout.mixed).not.toContain('flex')
  expect(layout.end).toBe(layout.edge)
  expect(layout.ellipsis).toBe('ellipsis')
  expect(layout.clipped).toBe(true)
})
