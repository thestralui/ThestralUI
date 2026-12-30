import { expect, test, type Locator, type Page } from '@playwright/test'
import { defaultConfig } from 'thestralui/presets/v6'
import { text } from 'node:stream/consumers'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Anchor, ThestralUIProvider, createThestralUI } from 'thestralui'
import { ANIMATION_DRIVERS, setupPage } from '../web/test-utils'

const openCase = (page: Page, scenario: string, animationDriver = 'css') =>
  setupPage(page, {
    type: 'useCase',
    name: 'BrowserInteractionsCase',
    searchParams: { scenario, animationDriver },
  })

async function assertMessage(frame: Locator, type: 'info' | 'error', text: string) {
  expect(await frame.getAttribute('role'), 'toast role').toBe(
    type === 'error' ? 'alert' : 'status'
  )
  expect(await frame.getAttribute('aria-live'), 'toast urgency').toBe(
    type === 'error' ? 'assertive' : 'polite'
  )
  expect(await frame.textContent(), 'announced message').toContain(text)
}

test('T-19 announces successive toast messages in the same region', async ({ page }) => {
  await openCase(page, 'Toast')
  const viewport = page.getByRole('region', { name: /Audit notifications/ })
  await expect(viewport).toHaveAttribute('aria-live', 'polite')
  const originalViewport = await viewport.elementHandle()
  await page.getByRole('button', { name: 'Save draft' }).click()
  const originalItem = await viewport.getByRole('status').elementHandle()
  await assertMessage(viewport.getByRole('status'), 'info', 'Draft saved')
  await page.getByRole('button', { name: 'Fail save' }).click()
  const alert = viewport.getByRole('alert')
  await assertMessage(alert, 'error', 'Save failed')
  expect(await alert.evaluate((el, old) => el === old, originalItem)).toBe(true)
  await page.getByRole('button', { name: 'Dismiss message' }).click()
  await expect(alert).toHaveCount(0)
  expect(await viewport.evaluate((el, old) => el === old, originalViewport)).toBe(true)
  await expect(viewport).toHaveAttribute('aria-live', 'polite')
})

async function assertStill(spinner: Locator) {
  expect(
    await spinner.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter((animation) => animation.playState === 'running' || animation.pending)
          .length
    ),
    'active spinner animations'
  ).toBe(0)
}

async function firstPaintAfterClick(button: Locator, target: string) {
  return button.evaluate((el, target) => {
    ;(el as HTMLElement).click()
    return new Promise<{ opacity: number; top: number; viewport: number }>((resolve) => {
      requestAnimationFrame(() => {
        const panel = document.querySelector<HTMLElement>(target)!
        resolve({
          opacity: +getComputedStyle(panel).opacity,
          top: panel.getBoundingClientRect().top,
          viewport: innerHeight,
        })
      })
    })
  }, target)
}

for (const driver of ANIMATION_DRIVERS) {
  for (const kind of ['Dialog', 'Popover', 'Toast', 'Sheet', 'Spinner']) {
    test(`T-20 ${kind} settles by the next frame with the ${driver} driver`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openCase(page, kind, driver)
      if (kind === 'Spinner') {
        const spinner = page.getByRole('progressbar', { name: 'Loading editor' })
        await assertStill(spinner)
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await expect
          .poll(() =>
            spinner.evaluate((el) => el.getAnimations({ subtree: true }).length)
          )
          .toBe(1)
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await expect
          .poll(() =>
            spinner.evaluate((el) => el.getAnimations({ subtree: true }).length)
          )
          .toBe(0)
      } else if (kind === 'Sheet') {
        const panel = page.getByTestId('sheet-panel')
        await expect
          .poll(() =>
            panel.evaluate((el) =>
              Math.abs(el.getBoundingClientRect().top - innerHeight / 2)
            )
          )
          .toBeLessThanOrEqual(1)
        const snap = await firstPaintAfterClick(
          page.getByRole('button', { name: 'Snap to quarter height' }),
          '[data-testid="sheet-panel"]'
        )
        expect(Math.abs(snap.top - snap.viewport * 0.75)).toBeLessThanOrEqual(1)
      } else {
        const open =
          kind === 'Toast'
            ? 'Save draft'
            : kind === 'Dialog'
              ? 'Open editor'
              : 'Open panel'
        await page.getByRole('button', { name: open }).click()
        const dim = page.getByRole('button', { name: 'Dim panel' })
        await expect(dim).toBeVisible()
        // Toast.Item marks both its positioning wrapper and its inner live region.
        const selector =
          kind === 'Toast' ? '[role="status"]' : '[data-testid="motion-target"]'
        expect((await firstPaintAfterClick(dim, selector)).opacity).toBeCloseTo(0.4, 3)
      }
    })
  }
}

async function assertDraft(input: Locator, scroller: Locator) {
  expect(await input.evaluate((el) => el === document.activeElement), 'draft focus').toBe(
    true
  )
  expect(await input.inputValue(), 'draft value').toBe('unsaved draft')
  expect(await scroller.evaluate((el) => el.scrollTop), 'draft scroll').toBe(96)
}

test('T-21 keeps the open editor, focus, unsaved text and scroll through theme switches', async ({
  page,
}) => {
  await openCase(page, 'theme')
  await page.getByRole('button', { name: 'Open editor' }).click()
  const dialog = page.getByRole('dialog', { name: 'Draft editor' })
  const input = dialog.getByRole('textbox', { name: 'Draft' })
  const scroll = dialog.getByTestId('draft-scroll')
  await input.fill('unsaved draft')
  await scroll.evaluate((el) => {
    el.scrollTop = 96
  })
  const original = await input.elementHandle()
  const shell = page.getByRole('button', {
    name: 'Switch to dark theme',
    includeHidden: true,
  })
  const color = () => dialog.evaluate((el) => getComputedStyle(el).backgroundColor)
  const light = await color()
  await shell.evaluate((el) => (el as HTMLElement).click())
  await expect.poll(color).not.toBe(light)
  await assertDraft(input, scroll)
  await page
    .getByRole('button', { name: 'Switch to light theme', includeHidden: true })
    .evaluate((el) => (el as HTMLElement).click())
  await expect.poll(color).toBe(light)
  await assertDraft(input, scroll)
  expect(await input.evaluate((el, old) => el === old, original)).toBe(true)
})

async function assertAnchor(link: Locator) {
  expect(
    await link.evaluate(
      (el) => el instanceof HTMLAnchorElement && el.getAttribute('href') === '#notes'
    ),
    'native anchor destination'
  ).toBe(true)
}

test('T-27 preserves modified clicks, middle click, new tabs, native context menu and downloads', async ({
  page,
  context,
  browserName,
}) => {
  // Owner decision 2026-12-02 (known-failures KF-4): Playwright's WebKit opens a
  // middle-clicked link in the same page, even a plain <a>, so there the middle click
  // is checked at the boundary the library controls (end of this test). Expires below.
  const webkitMiddleClick = browserName === 'webkit'
  if (webkitMiddleClick && Date.now() > Date.parse('2027-03-01'))
    throw Error('KF-4 WebKit middle-click exception expired: recheck Playwright WebKit')
  await openCase(page, 'links')
  const link = page.getByRole('link', { name: 'Review notes' })
  await assertAnchor(link)
  for (const click of [
    () => link.click({ modifiers: ['ControlOrMeta'] }),
    ...(webkitMiddleClick ? [] : [() => link.click({ button: 'middle' })]),
    () => page.getByRole('link', { name: 'Notes in a new tab' }).click(),
  ]) {
    const [tab] = await Promise.all([context.waitForEvent('page'), click()])
    await expect(tab).toHaveURL(/#notes$/)
    expect(new URL(page.url()).hash).toBe('')
    await tab.close()
  }
  await link.evaluate((el) =>
    window.addEventListener(
      'contextmenu',
      (e) => el.setAttribute('data-context', String(e.isTrusted && !e.defaultPrevented)),
      { once: true }
    )
  )
  await link.click({ button: 'right' })
  await expect(link).toHaveAttribute('data-context', 'true')
  await page.keyboard.press('Escape')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download draft' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('draft.txt')
  expect(await download.failure()).toBeNull()
  expect(await text(await download.createReadStream())).toBe('draft')
  if (webkitMiddleClick) {
    // a window listener runs after the library's handlers, so it sees whether any of
    // them took the middle click away from the browser
    await link.evaluate((el) =>
      window.addEventListener(
        'auxclick',
        (e) =>
          el.contains(e.target as Node) &&
          el.setAttribute('data-auxclick', String(e.button === 1 && !e.defaultPrevented)),
        { once: true }
      )
    )
    await link.click({ button: 'middle' })
    await expect(link).toHaveAttribute('data-auxclick', 'true')
  }
})

test('T-27 adjacent text can be copied and a wheel scrolls at 200% zoom', async ({
  page,
}) => {
  await openCase(page, 'links')
  const title = page.getByText('Copy the draft title', { exact: true })
  await title.click({ clickCount: 3 })
  await page.keyboard.press('ControlOrMeta+c')
  const pasted = page.getByRole('textbox', { name: 'Paste title' })
  await pasted.focus()
  await page.keyboard.press('ControlOrMeta+v')
  await expect(pasted).toHaveValue('Copy the draft title')
  await page.evaluate(() => {
    document.documentElement.style.zoom = '2'
  })
  const scroll = page.getByTestId('draft-scroll')
  await scroll.hover()
  await page.mouse.wheel(0, 120)
  await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
})

test('T-27 server-rendered Anchor navigates with JavaScript disabled', async ({
  baseURL,
  browser,
}) => {
  // createElement, not JSX: Playwright rewrites JSX in test files into component-test
  // placeholders that React cannot render
  const markup = renderToStaticMarkup(
    createElement(
      ThestralUIProvider,
      { config: createThestralUI(defaultConfig), defaultTheme: 'light' },
      createElement(Anchor, { href: '#notes' }, 'Server-rendered notes')
    )
  )
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  try {
    const noJS = await context.newPage()
    await noJS.route('**/server-link', (route) =>
      route.fulfill({ contentType: 'text/html', body: markup })
    )
    await noJS.goto('/server-link')
    const link = noJS.getByRole('link', { name: 'Server-rendered notes' })
    await assertAnchor(link)
    await link.click()
    await expect(noJS).toHaveURL(/#notes$/)
  } finally {
    await context.close()
  }
})

test('T-19 self-test rejects a polite error', async ({ page }) => {
  await page.setContent('<div role="alert" aria-live="polite">Save failed</div>')
  await expect(
    assertMessage(page.getByRole('alert'), 'error', 'Save failed')
  ).rejects.toThrow(/toast urgency/)
})

test('T-20 self-test rejects a spinning busy indicator', async ({ page }) => {
  await page.setContent('<div role="progressbar">Loading</div>')
  const spinner = page.getByRole('progressbar')
  await spinner.evaluate((el) =>
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, iterations: Infinity })
  )
  await expect(assertStill(spinner)).rejects.toThrow(/active spinner animations/)
})

test('T-21 self-test rejects a lost draft', async ({ page }) => {
  await page.setContent(
    '<input value="unsaved draft"/><div style="height:24px;overflow:auto"><p style="height:400px">Notes</p></div>'
  )
  const input = page.getByRole('textbox')
  await input.focus()
  const scroll = page.locator('div')
  await scroll.evaluate((el) => {
    el.scrollTop = 96
  })
  await assertDraft(input, scroll)
  await input.fill('')
  await expect(assertDraft(input, scroll)).rejects.toThrow(/draft value/)
})

test('T-27 self-test rejects an inert link', async ({ page }) => {
  await page.setContent('<span role="link">Review notes</span>')
  await expect(assertAnchor(page.getByRole('link'))).rejects.toThrow(
    /native anchor destination/
  )
})
