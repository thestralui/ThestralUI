import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { basename, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { gzipSync } from 'node:zlib'
import type { Violation } from '../../../repo/ci/lib/exceptions'

export const baselinePath = 'tests/perf/web/default-app-size-baseline.json'
const appPath = 'apps/benchmarks/default-app.tsx'
const styledViewPath = 'apps/benchmarks/thestralui-bench/src/baseline-styled-view.ts'
const assetNames = ['app.css', 'app.js']
const peer = /^(?:react|react-dom)(?:\/|$)/
const optional =
  /(?:^|\/)(?:animations|icons|(?:@thestralui|integrations|setup)\/(?:motion|reanimated)|react-native-reanimated|react-native-web|react-native)(?:\/|$)|\.native\.(?:m?js|cjs|tsx?)$/

interface Asset {
  name: string
  raw: number
  gzip: number
  body: Buffer
}

export interface DefaultAppReference {
  node: string
  zlib: string
  libraryGzip: number
  coldGzip: number
  inputs: Record<string, string[]>
  styledViewInputs: string[]
}

async function bundle(entry: string, externalPeers: boolean) {
  const { build } = await import('esbuild')
  const { metafile, outputFiles } = await build({
    entryPoints: [entry],
    outfile: 'app.js',
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    conditions: ['browser', 'production', 'module'],
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.THESTRALUI_TARGET': '"web"',
      'process.env': '{}',
    },
    external: externalPeers ? ['react', 'react-dom'] : [],
    // Workspace TS aliases point to source. Consumers resolve package exports through node_modules.
    tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } },
    write: false,
    metafile: true,
  })
  const inputs: Record<string, string[]> = {}
  const assets = outputFiles.map((file) => {
    const name = basename(file.path)
    const metadata = metafile.outputs[relative(process.cwd(), file.path)]
    for (const dep of metadata.imports) {
      assert.ok(
        externalPeers && dep.external && peer.test(dep.path),
        'Unmeasured import ' + dep.path
      )
    }
    inputs[name] = Object.entries(metadata.inputs)
      .filter(([, contribution]) => contribution.bytesInOutput > 0)
      .map(([path]) => path)
      .sort()
    assert.ok(
      !inputs[name].some((path) => path.includes('/react-native-enriched-html/')),
      'The starter must not ship the rich text editor or its stylesheet in ' + name
    )
    const body = gzipSync(file.contents, { level: 9 })
    return { name, raw: file.contents.length, gzip: body.length, body }
  })
  assert.deepEqual(
    assets.map((row) => row.name).sort(),
    entry === styledViewPath ? ['app.js'] : assetNames,
    'Unexpected built assets'
  )
  return { assets, inputs, gzip: assets.reduce((sum, row) => sum + row.gzip, 0) }
}

export async function measureDefaultApp(): Promise<DefaultAppReference> {
  const [library, cold, styled] = await Promise.all([
    bundle(appPath, true),
    bundle(appPath, false),
    bundle(styledViewPath, true),
  ])
  for (const dependency of ['react', 'react-dom']) {
    assert.ok(
      cold.inputs['app.js'].some((input) =>
        input.includes('node_modules/' + dependency + '/')
      ),
      'Cold build omitted ' + dependency
    )
  }
  return {
    node: process.versions.node,
    zlib: process.versions.zlib!,
    libraryGzip: library.gzip,
    coldGzip: cold.gzip,
    inputs: library.inputs,
    styledViewInputs: styled.inputs['app.js'],
  }
}

export function enforceAppCeiling(
  metric: 'libraryGzip' | 'coldGzip',
  bytes: number,
  candidate: DefaultAppReference,
  base?: DefaultAppReference
) {
  assert.ok(
    Number.isSafeInteger(bytes) && bytes > 0,
    'Invalid ' + metric + ' measurement'
  )
  for (const [source, reference] of [
    ['candidate', candidate],
    ['base', base],
  ] as const) {
    if (reference === undefined) continue
    const ceiling = reference[metric]
    assert.ok(
      Number.isSafeInteger(ceiling) && ceiling > 0,
      `Invalid ${source} ${metric} ceiling`
    )
    assert.ok(
      bytes <= ceiling,
      `${metric} measured ${bytes} B, exceeding ${source} ceiling ${ceiling} B`
    )
  }
  if (base === undefined)
    assert.equal(
      candidate[metric],
      bytes,
      `${metric} must match its exact first measurement`
    )
}

export function checkDefaultApp(
  actual: DefaultAppReference,
  baseline: DefaultAppReference,
  base?: DefaultAppReference,
  mode: 'legacy' | 'reviewed' = 'legacy'
): Violation[] {
  const violations: Violation[] = []
  const report = (rule: string, snippet: string, message: string) => {
    violations.push({ path: appPath, rule, snippet, message })
  }
  assert.equal(actual.node, baseline.node, 'Pinned default app Node version changed')
  assert.equal(actual.zlib, baseline.zlib, 'Pinned default app zlib version changed')
  for (const metric of ['libraryGzip', 'coldGzip'] as const) {
    const bytes = actual[metric]
    enforceAppCeiling(metric, bytes, baseline, base)
    // Legacy baskets also have an aspirational target. Reviewed baskets
    // enforce the two measured limits as hard failures above.
    if (mode === 'legacy' && bytes > 60_000) {
      report(
        metric + '-60kb',
        'default app over 60000 B',
        `${metric} measures ${bytes} B against the 60,000 B target`
      )
    }
  }
  if (!isDeepStrictEqual(actual.inputs, baseline.inputs)) {
    report(
      'default-inputs',
      JSON.stringify(actual.inputs),
      'JS or CSS inputs changed in the starter basket'
    )
  }
  if (!isDeepStrictEqual(actual.styledViewInputs, baseline.styledViewInputs)) {
    report(
      'styled-view-inputs',
      JSON.stringify(actual.styledViewInputs),
      'Inputs changed in the default styled-view fixture'
    )
  }
  for (const path of actual.styledViewInputs.filter((input) => optional.test(input))) {
    report(
      'styled-view-leak',
      path,
      'Optional dependency contributes bytes to the styled-view fixture: ' + path
    )
  }
  return violations
}

export async function serveAssets(assets: Asset[]) {
  const counts = new Map<string, number>()
  const server = createServer((req, res) => {
    if (req.url === '/') {
      res
        .writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' })
        .end(
          '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><div id="app"></div><script type="module" src="/app.js"></script>'
        )
      return
    }
    const asset = assets.find((row) => '/' + row.name === req.url)
    if (!asset) {
      res.writeHead(404).end()
      return
    }
    counts.set(asset.name, (counts.get(asset.name) ?? 0) + 1)
    res
      .writeHead(200, {
        'Content-Type': asset.name.endsWith('.css') ? 'text/css' : 'text/javascript',
        'Content-Encoding': 'gzip',
        'Content-Length': asset.gzip,
        'Cache-Control': 'no-store',
      })
      .end(asset.body)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  return {
    origin: 'http://127.0.0.1:' + address.port,
    counts,
    async close() {
      server.closeAllConnections()
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      })
    },
  }
}

interface Transfer {
  url: string
  encoded: number
  decoded: number
}

export function checkTransfer(
  assets: Asset[],
  server: Awaited<ReturnType<typeof serveAssets>>,
  entries: Transfer[],
  errors: string[]
) {
  assert.deepEqual(errors, [], 'Browser errors: ' + errors.join(', '))
  assert.deepEqual(
    entries.map((row) => row.url).sort(),
    assets.map((row) => server.origin + '/' + row.name).sort(),
    'Missing, duplicate or unexpected browser resource'
  )
  for (const asset of assets) {
    const entry = entries.find((row) => row.url === server.origin + '/' + asset.name)!
    assert.equal(entry.encoded, asset.gzip, asset.name + ' encoded bytes')
    assert.equal(entry.decoded, asset.raw, asset.name + ' decoded bytes')
    assert.equal(server.counts.get(asset.name), 1, asset.name + ' served count')
  }
}

async function coldTransfer() {
  const { chromium } = await import('@playwright/test')
  const { assets, gzip } = await bundle(appPath, false)
  const server = await serveAssets(assets)
  try {
    const browser = await chromium.launch({ headless: true })
    try {
      const page = await browser.newPage({ serviceWorkers: 'block' })
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('requestfailed', (request) =>
        errors.push(request.url() + ' ' + request.failure()?.errorText)
      )
      page.on('response', (response) => {
        if (!response.ok()) errors.push(response.url() + ' ' + response.status())
      })
      await page.goto(server.origin)
      await page.getByRole('button', { name: 'Edit name' }).click()
      await page.getByRole('textbox', { name: 'Name' }).fill('Ada')
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      await page.locator('#saved-name').getByText('Ada', { exact: true }).waitFor()
      const entries = await page.evaluate(() =>
        (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
          .filter((row) => !row.name.startsWith('data:'))
          .map((row) => ({
            url: row.name,
            encoded: row.encodedBodySize,
            decoded: row.decodedBodySize,
          }))
      )
      checkTransfer(assets, server, entries, errors)
      return { coldGzip: gzip, assets: entries }
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(
    process.versions.node,
    readFileSync('.node-version', 'utf8').trim(),
    'Use the pinned Node to measure gzip'
  )
  const mode = process.argv[2]
  assert.ok(
    mode === 'build' || mode === 'cold',
    'Usage: node tests/perf/web/check-default-app.mts build|cold'
  )
  console.log(
    JSON.stringify(mode === 'build' ? await measureDefaultApp() : await coldTransfer())
  )
}
