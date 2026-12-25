import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
import type { Options } from './FocusScopeBrowser'

declare const scope: typeof import('./FocusScopeBrowser')
declare const otherCopy: typeof import('./FocusScopeBrowser')

const load = browserCase('./FocusScopeBrowser.tsx', 'scope')
const loadOtherCopy = browserCase('./FocusScopeBrowser.tsx', 'otherCopy')

test.beforeEach(async ({ page }) => {
  await load(page)
})

async function settle(page: Page) {
  // Focus recovery runs in the frame after browser focus and mutation events.
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => done()))
      })
  )
}

async function render(page: Page, props: Options = {}) {
  await page.evaluate((props) => scope.render(props), props)
  await settle(page)
}

async function focused(page: Page) {
  await settle(page)
  return page.evaluate(() => {
    let current = document.activeElement
    while (current?.shadowRoot?.activeElement) current = current.shadowRoot.activeElement
    return current?.id
  })
}

test('an exiting zero-focus scope releases other controls', async ({ page }) => {
  await render(page, { noFocus: true, forceUnmount: true })
  expect(
    await page.evaluate(() => {
      scope.nodes.outside.focus()
      return document.activeElement === scope.nodes.outside
    })
  ).toBe(true)
})

test('a child with autoFocus preserves the opener', async ({ page }) => {
  await render(page, { content: 'auto' })
  expect(await focused(page)).toBe('first')
  await page.evaluate(() => scope.close())
  expect(await page.evaluate(() => document.activeElement === scope.nodes.opener)).toBe(
    true
  )
})

test('unspecified controller handlers preserve both scope callbacks', async ({
  page,
}) => {
  await render(page, { controller: { loop: true } })
  await page.evaluate(() => scope.close())
  expect(await page.evaluate(() => scope.events)).toEqual(['open', 'close'])
})

test('a closed scope cannot be enabled by a controller', async ({ page }) => {
  await render(page, {
    enabled: false,
    forceUnmount: true,
    trapped: false,
    controller: { enabled: true, trapped: true },
  })
  expect(await page.evaluate(() => document.activeElement === scope.nodes.opener)).toBe(
    true
  )
})

test('a trap with only static content holds keyboard focus', async ({ page }) => {
  await render(page, { trapped: true, content: 'text' })
  expect(
    await page.evaluate(() => scope.nodes.host.contains(document.activeElement))
  ).toBe(true)
})

test('a programmatically focused ancestor cannot bypass the trap', async ({ page }) => {
  await render(page, { trapped: true })
  await page.evaluate(() => scope.nodes.host.focus())
  expect(await focused(page)).toBe('first')
})

test('a portaled trap recovers focus in its owning frame', async ({ page }) => {
  await render(page, { trapped: true, iframe: true })
  const frame = page.frameLocator('iframe')
  await frame.locator('#outside').focus()
  await settle(page)
  expect(
    await frame
      .locator('#first')
      .evaluate((node) => node === node.ownerDocument.activeElement)
  ).toBe(true)
})

test('losing focus to no target does not escape a trap', async ({ page }) => {
  await render(page, { trapped: true })
  await page.locator('#first').blur()
  expect(await focused(page)).toBe('first')
})

test('a hidden scope does not suspend a visible trap', async ({ page }) => {
  await render(page, { trapped: true, hiddenSibling: true })
  await page.locator('#first').focus()
  await page.evaluate(() => scope.nodes.outside.focus())
  expect(await focused(page)).toBe('first')
})

test('an untrapped inner scope keeps its parent modal', async ({ page }) => {
  await render(page, { trapped: true })
  await render(page, { trapped: true, nested: 'untrapped' })
  await page.locator('#inner').focus()
  await page.evaluate(() => scope.nodes.outside.focus())
  expect(await focused(page)).toBe('inner')
})

test('recovery remembers where autofocus actually landed', async ({ page }) => {
  await render(page, { trapped: true, content: 'redirect' })
  expect(await focused(page)).toBe('last')
  await page.evaluate(() => {
    scope.nodes.outside.focus()
  })
  expect(await focused(page)).toBe('last')
})

test('delayed nonmodal autofocus yields to an outside selection', async ({ page }) => {
  await page.evaluate(() => {
    scope.render({ focusOnIdle: { min: 80, max: 120 } })
    scope.nodes.outside.focus()
  })
  await page.waitForTimeout(160)
  expect(await page.evaluate(() => document.activeElement === scope.nodes.outside)).toBe(
    true
  )
})

test('a disabled previous control falls back to a working control', async ({ page }) => {
  await render(page, { trapped: true })
  await page.locator('#first').evaluate((node: HTMLInputElement) => {
    node.disabled = true
  })
  await page.evaluate(() => scope.nodes.outside.focus())
  expect(await focused(page)).toBe('last')
})

test('turning trapping on recovers an existing scope', async ({ page }) => {
  await render(page)
  await page.evaluate(() => scope.nodes.outside.focus())
  await render(page, { trapped: true })
  expect(await focused(page)).toBe('first')
})

test('initial focus includes actionable links', async ({ page }) => {
  await render(page, { content: 'links' })
  expect(await focused(page)).toBe('first')
})

test('nested traps mounted at once give the inner trap priority', async ({ page }) => {
  await render(page, { trapped: true, nested: 'trapped' })
  await page.locator('#first').focus()
  expect(await focused(page)).toBe('inner')
})

test('numeric focusOnIdle honors a delay beyond the default cap', async ({ page }) => {
  const elapsed = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const start = performance.now()
        document.addEventListener('focusin', () => resolve(performance.now() - start), {
          once: true,
        })
        scope.render({ focusOnIdle: 300 })
      })
  )
  expect(elapsed).toBeGreaterThanOrEqual(300)
})

test('new equal idle bounds do not end the focus session', async ({ page }) => {
  await render(page, { focusOnIdle: { min: 1, max: 2 } })
  await page.locator('#last').focus()
  await render(page, { focusOnIdle: { min: 1, max: 2 } })
  expect(await page.evaluate(() => scope.events)).toEqual(['open'])
  expect(await focused(page)).toBe('last')
})

test('restoring focus leaves the prior text selection intact', async ({ page }) => {
  await render(page)
  await page.evaluate(() => scope.close())
  expect(
    await page.evaluate(() => {
      const { opener } = scope.nodes
      return [
        document.activeElement === opener,
        opener.selectionStart,
        opener.selectionEnd,
      ]
    })
  ).toEqual([true, 3, 5])
})

test('zero-focus toggles keep the original session and return target', async ({
  page,
}) => {
  await render(page)
  await render(page, { noFocus: true })
  expect(await page.evaluate(() => scope.events)).toEqual(['open'])
  await render(page)
  await page.evaluate(() => scope.close())
  expect(await page.evaluate(() => document.activeElement === scope.nodes.opener)).toBe(
    true
  )
})

const loops: [string, Options][] = [
  ['shadow tree', { content: 'shadow', trapped: true }],
  ['disabled or inert subtree', { content: 'disabled', trapped: true }],
  ['loop without a trap', { trapped: false }],
  ['checked radio group', { content: 'radio', trapped: true }],
]
for (const [name, props] of loops) {
  test('Tab wraps at the actual boundary of a ' + name, async ({ page }) => {
    await render(page, { ...props, loop: true })
    await page.locator('#last').focus()
    await page.keyboard.press('Tab')
    expect(await focused(page)).toBe('first')
    await page.keyboard.press('Shift+Tab')
    expect(await focused(page)).toBe('last')
  })
}

test('wrapped keyboard focus scrolls back into view', async ({ page }) => {
  await render(page, { trapped: true, content: 'scroll', loop: true })
  await page.locator('#last').focus()
  await page.locator('#last').scrollIntoViewIfNeeded()
  await page.keyboard.press('Tab')
  expect(await focused(page)).toBe('first')
  expect(
    await page.locator('#first').evaluate((node) => node.parentElement!.scrollTop)
  ).toBe(0)
})

const guard = '[data-thestralui-focus-guard]'
test('focus guards stay at the edges after new portals mount', async ({ page }) => {
  await render(page, { guards: true })
  await page.evaluate(() => document.body.append(document.createElement('button')))
  await settle(page)
  expect(
    await page
      .locator('body > :last-child')
      .evaluate((node, selector) => node.matches(selector), guard)
  ).toBe(true)
})

test('portaled guards belong only to the receiving document', async ({ page }) => {
  await render(page, { guards: true, iframe: true })
  expect(await page.frameLocator('iframe').locator(guard).count()).toBe(2)
  expect(await page.locator(guard).count()).toBe(0)
})

test('guards stay until the last installed package copy unmounts', async ({ page }) => {
  await render(page, { guards: true })
  await loadOtherCopy(page)
  await page.evaluate(() => otherCopy.render({ guards: true }))
  await settle(page)
  await page.evaluate(() => scope.close())
  expect(await page.locator(guard).count()).toBe(2)
  await page.evaluate(() => otherCopy.close())
  expect(await page.locator(guard).count()).toBe(0)
})
