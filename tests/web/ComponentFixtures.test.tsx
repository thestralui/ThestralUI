import { expect, test, type Page } from '@playwright/test'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const fixtures = readdirSync(resolve(__dirname, '../../apps/harness/src/families'))
  .filter((name) => name.endsWith('Fixture.tsx'))
  .map((name) => name.replace(/\.tsx$/, ''))
  .sort()

function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

async function checkFixture(page: Page, name: string, errors: string[]) {
  expect(errors, name).toEqual([])
  const content = page.locator(`[data-test-app-case="${name}"] :visible`).first()
  await expect(content, name).toBeVisible()
  expect(errors, name).toEqual([])
}

test('discovers the public component fixtures', () => {
  expect(fixtures).toContain('ButtonFixture')
})

for (const name of fixtures) {
  test(`${name} renders without errors`, async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(`/?test=${name}&animationDriver=css`, { waitUntil: 'networkidle' })
    // Firefox can report network idle while the deferred app script is still running.
    await page.waitForLoadState('load')
    await checkFixture(page, name, errors)
  })
}

test('detects console errors, uncaught errors and an empty fixture inside a populated shell', async ({
  page,
}) => {
  const errors = collectErrors(page)
  await page.setContent(
    '<main>Test toolbar</main><div data-test-app-case="Fixture"><button>Press</button></div>'
  )
  await checkFixture(page, 'Fixture', errors)
  await page.evaluate(() => console.error('broken fixture'))
  await expect(checkFixture(page, 'Fixture', errors)).rejects.toThrow(/broken fixture/)
  errors.length = 0
  await page.evaluate(() =>
    setTimeout(() => {
      throw Error('render failed')
    }, 0)
  )
  await expect.poll(() => errors).toContain('render failed')
  await expect(checkFixture(page, 'Fixture', errors)).rejects.toThrow(/render failed/)
  await page.locator('[data-test-app-case]').evaluate((node) => node.replaceChildren())
  await expect(checkFixture(page, 'Fixture', [])).rejects.toThrow(/toBeVisible/)
})
