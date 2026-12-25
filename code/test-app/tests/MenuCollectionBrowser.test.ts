import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const collectionBrowser: typeof import('./MenuCollectionBrowser')
const load = browserCase('./MenuCollectionBrowser.tsx', 'collectionBrowser')
test.beforeEach(async ({ page }) => load(page))

test('an adapter that consumes data attributes keeps its DOM position', async ({
  page,
}) => {
  expect((await page.evaluate(() => collectionBrowser.order('host'))).names).toEqual([
    'first',
    'second',
    'last',
  ])
})
test('a registered item without a mounted host is not a focus candidate', async ({
  page,
}) => {
  expect((await page.evaluate(() => collectionBrowser.order('missing'))).names).toEqual([
    'first',
    'last',
  ])
})
test('sorting registered commands does not repeatedly scan all DOM nodes', async ({
  page,
}) => {
  const { names, scans } = await page.evaluate(() => collectionBrowser.order('many'))
  expect(names).toHaveLength(202)
  expect(scans).toBe(0)
})
