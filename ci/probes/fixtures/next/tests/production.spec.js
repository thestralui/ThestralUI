import { expect, test } from '@playwright/test'
import { getByRole } from '@testing-library/dom'
import { JSDOM } from 'jsdom'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

function initialForm(html) {
  const { document } = new JSDOM(html).window
  const main = getByRole(document.body, 'main')
  expect(getByRole(main, 'heading', { name: 'Project editor' }).tagName).toBe('H1')
  expect(
    getByRole(main, 'textbox', { name: 'Project title' }).getAttribute('placeholder')
  ).toBe('Working title')
  expect(
    getByRole(main, 'button', { name: 'Review project' }).getAttribute('aria-expanded')
  ).toBe('false')
  const link = getByRole(main, 'link', { name: 'Jump to notes' })
  expect(link.getAttribute('href')).toBe('#notes')
  expect(
    document
      .getElementById('notes')
      ?.contains(getByRole(main, 'button', { name: 'Notes' }))
  ).toBe(true)
  expect(getByRole(main, 'tab', { name: 'Summary' }).getAttribute('aria-selected')).toBe(
    'true'
  )
  expect(getByRole(main, 'tabpanel', { name: 'Summary' }).textContent).toBe(
    'Current project summary'
  )
  expect(getByRole(main, 'region', { name: 'Notes' }).textContent).toBe(
    'Original project notes'
  )
}

async function routeDocument(request, pathname) {
  const response = await request.get(pathname)
  expect(response.status(), pathname).toBe(200)
  return new JSDOM(await response.text(), { url: response.url() }).window.document
}

function assets(external, inline) {
  const manifest = new Map()
  const inlineBodies = executableInlineScripts(inline).map((body) => ['', body])
  for (const [src, body] of [...external, ...inlineBodies]) {
    const url = src && new URL(src)
    const path = url ? url.pathname + url.search : ''
    const digest = createHash('sha256').update(body).digest('hex')
    const key = path + '\n' + digest
    const asset = manifest.get(key)
    if (asset) asset.count++
    else manifest.set(key, { path, digest, count: 1, size: gzipSync(body).length })
  }
  return manifest
}

function additionalBytes(assets, framework) {
  let bytes = 0
  for (const [key, { count, size }] of assets) {
    bytes += Math.max(0, count - (framework.get(key)?.count ?? 0)) * size
  }
  return bytes
}

function scriptBudget([framework, foundations, editor]) {
  expect(framework.size, 'empty framework control').toBeGreaterThan(0)
  expect(
    additionalBytes(foundations, framework),
    'extra foundation script bytes (gzip)'
  ).toBe(0)
  const frameworkScripts = [...framework.values()]
  const hasInteractiveChunk = [...editor.values()].some(
    ({ path, digest }) =>
      path &&
      frameworkScripts.every((script) => script.path !== path && script.digest !== digest)
  )
  expect(hasInteractiveChunk, 'missing interactive control script').toBe(true)
}

// RSC responses carry route-specific data in a script containing one literal Flight push.
function executableInlineScripts(texts) {
  return texts.filter((text) => {
    const push = /^self\.__next_f\.push\(([\s\S]*)\);?$/.exec(text.trim())
    if (push) {
      try {
        const frame = JSON.parse(push[1])
        if (
          Array.isArray(frame) &&
          frame.length === 2 &&
          [1, 3].includes(frame[0]) &&
          typeof frame[1] === 'string'
        )
          return false
      } catch {
        // Additional statements are executable and count against the budget.
      }
    }
    return text.trim().length > 0
  })
}

const inlineSelector =
  'script:not([src]):is(:not([type]), [type=""], [type="module"], [type*="javascript" i], [type*="ecmascript" i])'

async function declaredScripts(request, doc) {
  const inline = [...doc.querySelectorAll(inlineSelector)].map(
    (script) => script.textContent
  )
  const external = await Promise.all(
    [...doc.querySelectorAll('script[src]')].map(async ({ src }) => {
      expect(new URL(src).origin).toBe(doc.location.origin)
      const response = await request.get(src)
      expect(response.status(), src).toBe(200)
      return [src, await response.body()]
    })
  )
  return assets(external, inline)
}

async function loadedScripts(browser, baseURL, route) {
  const page = await browser.newPage()
  try {
    const scripts = []
    page.on('response', (response) => {
      if (response.request().resourceType() === 'script') scripts.push(response)
    })
    expect(
      (await page.goto(baseURL + route, { waitUntil: 'networkidle' })).status()
    ).toBe(200)
    const external = await Promise.all(
      scripts.map(async (response) => {
        expect(response.ok(), response.url()).toBe(true)
        expect(new URL(response.url()).origin).toBe(baseURL)
        return [response.url(), await response.body()]
      })
    )
    const inline = await page
      .locator(inlineSelector)
      .evaluateAll((nodes) => nodes.map((node) => node.textContent))
    return assets(external, inline)
  } finally {
    await page.close()
  }
}

const routes = ['/framework', '/foundations', '/editor']

test('initial HTML includes the named field and closed dialog trigger', async ({
  request,
}) => {
  const response = await request.get('/editor')
  expect(response.status()).toBe(200)
  initialForm(await response.text())
})

test('self-test rejects a field delivered only by client JavaScript', async ({
  request,
}) => {
  const doc = await routeDocument(request, '/editor')
  doc.querySelector('input').remove()
  expect(() => initialForm(doc.documentElement.outerHTML)).toThrow(/textbox/)
})

test('production foundations render styled ThestralUI elements with zero additional declared JS', async ({
  request,
}) => {
  const docs = await Promise.all(routes.map((route) => routeDocument(request, route)))
  const heading = getByRole(docs[1].body, 'heading', {
    name: 'Project overview',
    level: 1,
  })
  expect(heading.classList.contains('is_Text')).toBe(true)
  expect(docs[1].querySelector('main > .is_View span.is_Text')?.textContent).toBe(
    'Read the project notes.'
  )
  scriptBudget(await Promise.all(docs.map((doc) => declaredScripts(request, doc))))
})

test('self-test rejects an interactive chunk added to server-only HTML', async ({
  request,
}) => {
  const docs = await Promise.all(routes.map((route) => routeDocument(request, route)))
  const editorScript = [...docs[2].scripts].find(
    (script) =>
      script.src &&
      ![...docs[0].scripts].some((frameworkScript) => frameworkScript.src === script.src)
  )
  expect(editorScript, 'missing interactive control script').toBeTruthy()
  docs[1].head.appendChild(editorScript.cloneNode(true))
  const manifests = await Promise.all(docs.map((doc) => declaredScripts(request, doc)))
  expect(() => scriptBudget(manifests)).toThrow(/extra foundation script bytes/)
})

test('self-test charges extra inline code after a framework Flight payload', async ({
  request,
}) => {
  const docs = await Promise.all(routes.map((route) => routeDocument(request, route)))
  const flight = [...docs[1].scripts].find((script) =>
    script.textContent.startsWith('self.__next_f.push(')
  )
  expect(flight).toBeTruthy()
  flight.append(';globalThis.extraFoundationCode = true')
  const manifests = await Promise.all(docs.map((doc) => declaredScripts(request, doc)))
  expect(() => scriptBudget(manifests)).toThrow(/extra foundation script bytes/)
})

test('self-test charges a framework chunk requested under a second URL', async ({
  request,
}) => {
  const docs = await Promise.all(routes.map((route) => routeDocument(request, route)))
  const alias = docs[0].querySelector('script[src]').cloneNode(true)
  const url = new URL(alias.src)
  url.searchParams.set('copy', '1')
  alias.src = url.href
  docs[1].head.appendChild(alias)
  const manifests = await Promise.all(docs.map((doc) => declaredScripts(request, doc)))
  expect(() => scriptBudget(manifests)).toThrow(/extra foundation script bytes/)
  expect(() => scriptBudget([manifests[0], manifests[0], manifests[1]])).toThrow(
    /missing interactive control script/
  )
})

test('self-test charges a second copy of the framework inline bootstrap', async ({
  request,
}) => {
  const docs = await Promise.all(routes.map((route) => routeDocument(request, route)))
  const bootstrap = [...docs[0].querySelectorAll(inlineSelector)].find(
    (script) => executableInlineScripts([script.textContent]).length
  )
  expect(bootstrap, 'missing inline bootstrap').toBeTruthy()
  docs[1].head.appendChild(bootstrap.cloneNode(true))
  const manifests = await Promise.all(docs.map((doc) => declaredScripts(request, doc)))
  expect(() => scriptBudget(manifests)).toThrow(/extra foundation script bytes/)
})

test('server-only foundations also load zero incremental scripts at runtime', async ({
  browser,
  baseURL,
}) => {
  scriptBudget(
    await Promise.all(routes.map((route) => loadedScripts(browser, baseURL, route)))
  )
})

function diagnostics(page, baseURL) {
  const errors = []
  const external = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (
      message.type() === 'error' ||
      (message.type() === 'warning' &&
        /hydrat|did not match|mismatch|server.rendered/i.test(message.text()))
    ) {
      errors.push(message.text())
    }
  })
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== baseURL) external.push(request.url())
  })
  return () => {
    expect(errors, 'browser and hydration diagnostics').toEqual([])
    expect(external, 'cross-origin requests').toEqual([])
  }
}

test('production hydration preserves input, dialog labelling, Escape and focus', async ({
  page,
  baseURL,
}) => {
  const check = diagnostics(page, baseURL)
  const response = await page.goto('/editor')
  expect(response.status()).toBe(200)
  initialForm(await response.text())
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'true')
  const trigger = page.getByRole('button', { name: 'Review project' })
  const token = await trigger.evaluate((node) =>
    getComputedStyle(node).getPropertyValue('--c-size-4').trim()
  )
  expect(token).toMatch(/^\d+(\.\d+)?px$/)
  await expect(trigger).toHaveCSS('min-height', token)
  const field = page.getByRole('textbox', { name: 'Project title' })
  await field.fill('Review with the team')
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Review details' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute(
    'aria-labelledby',
    await dialog.getByRole('heading', { name: 'Review details' }).getAttribute('id')
  )
  const close = dialog.getByRole('button', { name: 'Close review' })
  const shortcut = dialog.locator('kbd')
  await expect(shortcut).toHaveText('Escape')
  await expect(close).toHaveAttribute(
    'aria-describedby',
    await shortcut.getAttribute('id')
  )
  await expect(close).toHaveAccessibleDescription('Escape')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(field).toHaveValue('Review with the team')
  await page.waitForLoadState('networkidle')
  check()
})

test('self-test detects a real hydration mismatch and an external request', async ({
  page,
  baseURL,
}) => {
  const check = diagnostics(page, baseURL)
  await page.route('**/editor', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        '<h1>Project editor</h1>',
        '<h1>Different server title</h1>'
      ),
    })
  })
  await page.goto('/editor', { waitUntil: 'networkidle' })
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'true')
  expect(() => check()).toThrow(/browser and hydration diagnostics/)
  const checkRequest = diagnostics(page, baseURL)
  await page.route('https://unexpected.invalid/**', (route) =>
    route.fulfill({ body: '', headers: { 'access-control-allow-origin': '*' } })
  )
  await page.evaluate(() => fetch('https://unexpected.invalid/font.woff2'))
  expect(() => checkRequest()).toThrow(/cross-origin requests/)
})
