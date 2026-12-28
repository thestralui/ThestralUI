import { expect, test } from '@playwright/test'
import { stripVTControlCharacters } from 'node:util'

async function assertInitialHTML(page) {
  const main = page.getByRole('main')
  await expect(
    main.getByRole('heading', { name: 'Project editor', level: 1 })
  ).toBeVisible()
  await expect(main.getByRole('textbox', { name: 'Project title' })).toBeVisible()
  await expect(main.getByRole('button', { name: 'Review project' })).toHaveAttribute(
    'aria-expanded',
    'false'
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(main.getByRole('tab', { name: 'Summary' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  await expect(main.getByRole('tabpanel', { name: 'Summary' })).toHaveText(
    'Current project summary'
  )
  await expect(main.getByRole('button', { name: 'Notes' })).toHaveAttribute(
    'aria-expanded',
    'true'
  )
  await expect(main.getByRole('region', { name: 'Notes' })).toHaveText(
    'Original project notes'
  )
  const link = main.getByRole('link', { name: 'Jump to notes' })
  await expect(link).toHaveAttribute('href', '#notes')
  await link.click()
  await expect(main.locator('#notes:target')).toBeVisible()
}

// Playwright workers force colour, which splits a diffed value such as `#notes` with ANSI
// codes; report failures uncoloured so the self-test can match the target they name
function checkInitialHTML(page) {
  return assertInitialHTML(page).catch((error) => {
    error.message = stripVTControlCharacters(error.message)
    throw error
  })
}

test('Anchor, Tabs, Accordion and Dialog retain their initial semantics with JavaScript disabled', async ({
  page,
}) => {
  expect((await page.goto('/editor')).status()).toBe(200)
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'false')
  await checkInitialHTML(page)
})

test('self-test rejects a broken anchor in the script-disabled document', async ({
  page,
}) => {
  await page.route('**/editor', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace('href="#notes"', 'href="#missing"'),
    })
  })
  await page.goto('/editor')
  await expect(checkInitialHTML(page)).rejects.toThrow(/#notes/)
})
