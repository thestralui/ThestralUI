import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { readScenarios, runScenario, type Target } from '../support/scenarios/contract'

for (const scenario of readScenarios(join(__dirname, '../support/scenarios'))) {
  test(scenario.id, async ({ page }) => {
    await page.goto('/?test=' + scenario.fixture)
    const lookup = (target: Target) =>
      target.role === 'text'
        ? page
            .getByText(target.name, { exact: true })
            .and(page.locator(':not([aria-hidden="true"], [aria-hidden="true"] *)'))
        : page.getByRole(target.role, { name: target.name, exact: true })
    await runScenario(
      scenario,
      async (target) => {
        const locator = lookup(target)
        await expect(locator).toHaveCount(1)
        await expect(locator).toBeVisible()
        if (target.heading) {
          await expect(
            locator.and(page.getByRole('heading', { name: target.name, exact: true }))
          ).toHaveCount(1)
        }
        const state = await locator.evaluate((node) => ({
          checked: node.getAttribute('aria-checked') === 'true',
          selected: node.getAttribute('aria-selected') === 'true',
          busy: node.getAttribute('aria-busy') === 'true',
        }))
        return { ...state, visible: true, disabled: await locator.isDisabled() }
      },
      (target) => lookup(target).click(),
      async (first, second) => {
        const other = await lookup(second).elementHandle()
        return lookup(first).evaluate(
          (node, after) =>
            !!(node.compareDocumentPosition(after!) & Node.DOCUMENT_POSITION_FOLLOWING),
          other
        )
      }
    )
  })
}
