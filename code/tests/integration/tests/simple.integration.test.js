import { execFileSync, spawn } from 'node:child_process'
import { gzipSync } from 'node:zlib'
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createTestWorkspace } from '../../../../scripts/lib/test-workspace'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test as base } from '@playwright/test'
import waitPort from 'wait-port'

const host = '127.0.0.1'
const devPort = 5008
const prodPort = 5009
const hydratePort = 5010

const test = base.extend({
  developmentPort: async ({ browserName: _browserName }, run) => {
    await startDevServer()
    await run(devPort)
  },
  productionVite: async ({ page: _page }, run) => {
    await stopDevServer()
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      await run(await import('vite'))
    } finally {
      restoreNodeEnv(previous)
    }
  },
})

test.describe.configure({ mode: 'serial' })

function spawnServer(script, port) {
  const proc = spawn('bun', ['run', script, '--host', host, '--port', String(port)], {
    cwd: process.cwd(),
    stdio: 'pipe',
    detached: true,
  })
  proc.stdout.on('data', (d) => process.stdout.write(d))
  proc.stderr.on('data', (d) => console.log(d.toString()))
  return proc
}

async function killServer(proc) {
  if (proc.exitCode !== null || proc.signalCode) return

  await new Promise((resolve) => {
    let timeout
    let forceTimeout
    const finish = () => {
      clearTimeout(timeout)
      clearTimeout(forceTimeout)
      resolve()
    }
    timeout = setTimeout(() => {
      try {
        process.kill(-proc.pid, 'SIGKILL')
      } catch {
        // process may have exited between the timeout and the signal
      }
    }, 5000)
    forceTimeout = setTimeout(finish, 7000)

    proc.once('exit', finish)
    try {
      // Kill the entire process group so child processes release the port too.
      process.kill(-proc.pid, 'SIGTERM')
    } catch {
      finish()
    }
  })
}

async function waitForContent(page, port) {
  const pageErrors = []
  page.on('pageerror', (err) => pageErrors.push(err.message))

  const logs = {
    error: [],
    warn: [],
    log: [],
    info: [],
  }

  page.on('console', (message) => {
    logs[message.type()] ||= []
    logs[message.type()].push(message.text())
  })

  await page.goto(`http://${host}:${port}`, {
    waitUntil: 'load',
    timeout: 30000,
  })

  // wait for react to render
  try {
    await expect(page.getByText('Hello world').first()).toBeVisible({ timeout: 15000 })
  } catch (err) {
    // capture diagnostics before re-throwing
    const html = await page.content()
    console.error(`Page content:\n${html.slice(0, 2000)}`)
    if (pageErrors.length) {
      console.error(`Page errors:\n${pageErrors.join('\n')}`)
    }
    if (logs.error.length) {
      console.error(`Console errors:\n${logs.error.join('\n')}`)
    }
    throw err
  }

  if (logs.error.length) {
    console.info(`Error logs: `, logs.error.join('\n'))
  }

  if (logs.warn.length) {
    console.info(`Warn logs: `, logs.warn.join('\n'))
  }

  expect(pageErrors).toHaveLength(0)
  expect(logs.error.length).toBe(0)
  expect(logs.warn.length).toBe(0)

  await expect(page.locator('#hybrid-grid')).toHaveCSS('grid-template-columns', /.+ .+/)
  await expect(page.locator('#hybrid-grid')).toHaveCSS('opacity', '0.75')
  await expect(page.locator('#hybrid-grid')).toHaveCSS('backdrop-filter', /blur\(/)
  await expect(page.locator('#hybrid-arbitrary-child')).toHaveCSS(
    'color',
    'oklch(0.637 0.237 25.331)'
  )
  await expect(page.locator('#hybrid-container-child')).toHaveCSS(
    'grid-template-columns',
    /.+ .+ .+/
  )
  await expect(page.locator('#hybrid-container-child')).toHaveCSS('translate', '13px')
  await expect(page.locator('#hybrid-scanner-owned')).toHaveCSS(
    'grid-template-columns',
    '77px'
  )
  await expect(page.locator('#hybrid-cascade')).toHaveCSS('padding', '18px')
  await expect(page.locator('#hybrid-forward-late-prop')).toHaveCSS(
    'background-color',
    'rgb(84, 84, 84)'
  )
  await expect(page.locator('#theme-update-production')).toHaveCSS(
    'background-color',
    'rgb(12, 34, 56)'
  )
}

let development

function restoreNodeEnv(previous) {
  if (previous === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = previous
}

async function startDevServer() {
  if (development) return

  development = { originalNodeEnv: process.env.NODE_ENV }
  process.env.NODE_ENV = 'development'
  const { createServer } = await import('vite')
  development.server = await createServer({
    server: {
      host,
      port: devPort,
      strictPort: true,
      // Transform the entry while Playwright starts the browser and its first page.
      warmup: { clientFiles: ['./src/index.tsx'] },
    },
  })
  await development.server.listen()
}

async function stopDevServer() {
  if (!development) return

  const { server, originalNodeEnv } = development
  try {
    await server?.close()
  } finally {
    restoreNodeEnv(originalNodeEnv)
    development = undefined
  }
}

// HMR writes real edits. Run both dev and production against the same private app.
const source = process.cwd()
let project
test.beforeAll(() => {
  project = createTestWorkspace('integration-', {
    nodeModules: path.join(process.cwd(), '../../../node_modules'),
  })
  for (const file of [
    'src',
    'package.json',
    'index.html',
    'streaming.html',
    'vite.config.mts',
    'vite.config.thestralui.mts',
  ]) {
    cpSync(path.join(source, file), path.join(project.root, file), { recursive: true })
  }
  const tsconfig = JSON.parse(readFileSync('tsconfig.json', 'utf8'))
  for (const ref of tsconfig.references) ref.path = path.resolve(source, ref.path)
  writeFileSync(path.join(project.root, 'tsconfig.json'), JSON.stringify(tsconfig))
  process.chdir(project.root)
})
test.afterAll(async () => {
  try {
    await stopDevServer()
  } finally {
    process.chdir(source)
    project?.dispose()
  }
})

test(`loads dev mode no error or warning logs`, async ({ developmentPort, page }) => {
  const receipts = []
  page.on('console', async (message) => {
    const values = await Promise.all(
      message.args().map(async (argument) => await argument.jsonValue())
    )
    if (values[0] === '🔹 ThestralUI style receipt' || values[0] === 'receipt') {
      receipts.push(values[1])
    }
  })
  await waitForContent(page, developmentPort)
  await expect.poll(() => receipts.length).toBe(3)
  await expect(page.locator('#receipt-flattened')).toHaveCSS('padding', '10px')
  await expect(page.locator('#receipt-runtime')).toHaveCSS(
    'background-color',
    'rgb(255, 0, 0)'
  )
  await expect(page.locator('#receipt-dropped')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)'
  )

  const flattened = receipts.find(
    (receipt) =>
      receipt.component === 'View' &&
      receipt.styles.some((style) => style.prop === 'padding')
  )
  expect(flattened.tiers).toEqual(['lowered', 'flattened'])
  expect(flattened.styles).toEqual([
    {
      prop: 'padding',
      tier: 'flattened',
      why: 'The compiler emitted this prop on the flattened host element.',
    },
  ])

  const runtime = receipts.find((receipt) =>
    receipt.styles.some((style) => style.runtime)
  )
  expect(runtime.tiers).toEqual(['bailed'])
  expect(runtime.styles[0]).toEqual({
    prop: 'backgroundColor',
    tier: 'bailed',
    runtime: true,
    why: 'disableOptimization keeps the component on the runtime path. The ThestralUI runtime resolved this prop.',
  })

  const dropped = receipts.find((receipt) =>
    receipt.styles.some((style) => style.dropped)
  )
  expect(dropped.tiers).toEqual(['lowered', 'flattened'])
  expect(dropped.styles[0]).toEqual({
    prop: 'backgroundColor',
    tier: 'flattened',
    dropped: true,
    why: 'No web style output was produced for this prop.',
  })
})

test(`updates passthrough candidates on add, remove, and re-add`, async ({
  developmentPort,
  page,
}) => {
  const fixturePath = path.resolve('src/HmrCandidate.jsx')
  const tokensPath = path.resolve('src/tokens.ts')
  const original = readFileSync(fixturePath, 'utf8')
  const originalTokens = readFileSync(tokensPath, 'utf8')
  try {
    await page.goto(`http://${host}:${developmentPort}`)
    await expect(page.locator('#hybrid-hmr')).toHaveCSS('grid-template-columns', '121px')

    writeFileSync(fixturePath, original.replace('grid-cols-[121px]', 'grid-cols-[137px]'))
    await expect(page.locator('#hybrid-hmr')).toHaveCSS('grid-template-columns', '137px')

    writeFileSync(fixturePath, original.replace(' grid-cols-[121px]', ''))
    await expect(page.locator('#hybrid-hmr')).toHaveCSS('grid-template-columns', 'none')

    writeFileSync(fixturePath, original)
    await expect(page.locator('#hybrid-hmr')).toHaveCSS('grid-template-columns', '121px')

    writeFileSync(tokensPath, originalTokens.replace('  4: 44,', '  4: 48,'))
    await expect(page.locator('#hybrid-cascade')).toHaveCSS('padding', '21px')
    writeFileSync(tokensPath, originalTokens)
    await expect(page.locator('#hybrid-cascade')).toHaveCSS('padding', '18px')
  } finally {
    writeFileSync(fixturePath, original)
    writeFileSync(tokensPath, originalTokens)
  }
})

// The design note referenced below is archived in revision dee0f5a7.
test.fixme(
  'D3 layers runtime ThestralUI CSS with grammar-owned and passthrough Tailwind rules',
  // plans/dom-tailwind-flat-values.md:940-951: runtime layer interop is the
  // named unblocker; until then unlayered ThestralUI rules win over layered CSS.
  async ({ page }) => {
    const server = spawnServer('dev', devPort)
    try {
      await waitPort({ port: devPort, host })
      await page.goto(`http://${host}:${devPort}`)
      await expect(page.locator('#hybrid-grid')).toHaveCSS('display', 'grid')
      await expect(page.locator('#hybrid-cascade')).toHaveCSS(
        'background-color',
        'oklch(0.623 0.214 259.815)'
      )
    } finally {
      await killServer(server)
    }
  }
)

async function checkProductionPreview(page, port) {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host, port, strictPort: true } })
  try {
    await waitForContent(page, port)
  } finally {
    await server.close()
  }
}

test(`builds to prod same thing`, async ({ page, productionVite }) => {
  // the same app built through the regular @thestralui/vite-plugin: the CSS difference
  // below is exactly what @thestralui/tailwind/vite's official Tailwind engine adds
  const { build } = productionVite
  await build({
    configFile: 'vite.config.thestralui.mts',
    build: { outDir: 'dist-thestralui' },
  })
  await build()
  await checkProductionPreview(page, prodPort)

  const assets = readdirSync(path.resolve('dist/assets'))
  const css = assets
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.resolve('dist/assets', file), 'utf8'))
    .join('\n')
  const js = assets
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(path.resolve('dist/assets', file)))
  const clientJS = Buffer.concat(js).toString('utf8')
  const thestraluiCSS = readdirSync(path.resolve('dist-thestralui/assets'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.resolve('dist-thestralui/assets', file), 'utf8'))
    .join('\n')
  const selectorCount = (css.match(/{/g) || []).length
  const thestraluiSelectorCount = (thestraluiCSS.match(/{/g) || []).length
  const metrics = {
    cssBytes: Buffer.byteLength(css),
    cssGzipBytes: gzipSync(css).byteLength,
    thestraluiCSSBytes: Buffer.byteLength(thestraluiCSS),
    thestraluiCSSGzipBytes: gzipSync(thestraluiCSS).byteLength,
    cssDeltaBytes: Buffer.byteLength(css) - Buffer.byteLength(thestraluiCSS),
    cssDeltaGzipBytes: gzipSync(css).byteLength - gzipSync(thestraluiCSS).byteLength,
    selectorCount,
    thestraluiSelectorCount,
  }
  console.info(`D0 CSS metrics ${JSON.stringify(metrics)}`)

  // grid utilities are thestralui-owned; only the container-query variant stays
  // with the tailwind engine
  expect(css).toContain('grid-cols-3')
  expect(css).not.toMatch(/\.grid(?:[,{:]|\s)/)
  expect(css).not.toMatch(/\.grid-cols-2(?:[,{:]|\s)/)
  expect(css).not.toMatch(/\.p-4(?:[,{:]|\s)/)
  expect(css).not.toContain('box-sizing: border-box; border: 0 solid')
  expect(css).not.toMatch(/\*,\s*::before,\s*::after/)
  expect(css).not.toMatch(/body\s*{\s*margin:\s*0/)
  expect(css.indexOf('@layer thestralui')).toBeLessThan(css.indexOf('@layer utilities'))
  expect(clientJS).not.toMatch(
    /tailwindcss|@tailwindcss\/oxide|\bScanner\b|compiler\.build/
  )
  expect(metrics.cssDeltaBytes).toBeGreaterThan(0)
  expect(metrics.cssDeltaGzipBytes).toBeGreaterThan(0)
  expect(metrics.selectorCount).toBeGreaterThan(metrics.thestraluiSelectorCount)
  expect(gzipSync(css).byteLength).toBeLessThan(60_000)
  expect(js.reduce((size, chunk) => size + gzipSync(chunk).byteLength, 0)).toBeLessThan(
    500_000
  )
})

test('builds SSR without virtual CSS and hydrates it with the hybrid client', async ({
  page,
  productionVite,
}) => {
  const { createBuilder } = productionVite
  const builder = await createBuilder({
    builder: { sharedConfigBuild: true },
    environments: { ssr: { build: { ssr: 'src/ssr.tsx', outDir: 'dist-ssr' } } },
  })
  await builder.build(builder.environments.ssr)
  await builder.build(builder.environments.client)
  const output = readdirSync(path.resolve('dist-ssr')).find((file) =>
    file.endsWith('.js')
  )
  expect(output).toBeTruthy()
  const outputPath = path.resolve('dist-ssr', output)
  const serverCode = readFileSync(outputPath, 'utf8')
  expect(serverCode).not.toContain('virtual:thestralui-tailwind.css')
  // A production SSR process loads its own React runtime after the dev server has closed.
  const markup = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      'process.stdout.write((await import(process.argv[1])).render())',
      pathToFileURL(outputPath).href,
    ],
    { encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production' } }
  )
  expect(markup).toContain('Hello world')

  const clientHTMLPath = path.resolve('dist/index.html')
  const clientHTML = readFileSync(clientHTMLPath, 'utf8')
  const hydratedHTML = clientHTML.replace(
    /(<div id="root"[^>]*>)(<\/div>)/,
    `$1${markup}$2`
  )
  expect(hydratedHTML).not.toBe(clientHTML)
  writeFileSync(clientHTMLPath, hydratedHTML)

  try {
    await checkProductionPreview(page, hydratePort)
  } finally {
    writeFileSync(clientHTMLPath, clientHTML)
  }
})
