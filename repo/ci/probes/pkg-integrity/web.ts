import { chromium, expect, firefox, webkit } from '@playwright/test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cp, readFile, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'

type WebCase = {
  id: string
  framework: 'next' | 'vite'
  dependencies: Record<string, string>
  packed: string[]
}

// Next 15.0.4 is the first stable Next whose peers accept stable React 19.
const matrix = [
  ['next', 'min', '19.0.0', '15.0.4'],
  ['next', 'max', '19.3.1', '16.4.6'],
  ['vite', 'min', '19.0.0', '8.0.3'],
  ['vite', 'max', '19.3.1', '8.4.0'],
] as const

export const webCases: WebCase[] = matrix.map(([framework, tier, react, version]) => ({
  id: framework + '-' + tier,
  framework,
  dependencies: { react, 'react-dom': react, [framework]: version },
  packed: ['@thestralui/core'],
}))

export async function prepareWeb(root: string, cwd: string, variant: WebCase) {
  const src = join(root, 'tests/consumers/web')
  await cp(join(src, 'shared'), cwd, { recursive: true })
  await cp(join(src, variant.framework), cwd, { recursive: true })
  const lock = await readFile(join(src, 'locks', variant.id + '.json'), 'utf8')
  const manifest = JSON.parse(lock).packages['']
  for (const [name, version] of Object.entries(variant.dependencies)) {
    assert.equal(
      manifest.dependencies[name],
      version,
      variant.id + ' lock mismatch for ' + name
    )
  }
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({ ...manifest, private: true })
  )
  await writeFile(join(cwd, 'package-lock.json'), lock)
}

export async function verifyWebScreens(outputs: string[]) {
  assert(outputs.length, 'No consumer screens to render')
  const engine = process.env.PKG_INTEGRITY_BROWSER ?? 'chromium'
  assert(
    engine === 'chromium' || engine === 'webkit' || engine === 'firefox',
    `Unknown PKG_INTEGRITY_BROWSER ${engine}`
  )
  const hostedChrome =
    engine === 'chromium' &&
    process.env.GITHUB_ACTIONS === 'true' &&
    process.env.RUNNER_OS === 'Linux' &&
    !process.env.PLAYWRIGHT_BROWSERS_PATH
  const browser = await { chromium, firefox, webkit }[engine].launch({
    headless: true,
    channel: hostedChrome ? 'chrome' : undefined,
  })
  try {
    for (const output of outputs) {
      const server = Bun.serve({
        hostname: '127.0.0.1',
        port: 0,
        async fetch(request) {
          const pathname = decodeURIComponent(new URL(request.url).pathname)
          const file = resolve(
            output,
            '.' + (pathname === '/' ? '/index.html' : pathname)
          )
          if (
            !file.startsWith(resolve(output) + sep) ||
            !(await Bun.file(file).exists())
          ) {
            return new Response(null, { status: 404 })
          }
          return new Response(Bun.file(file))
        },
      })
      try {
        await using page = await browser.newPage()
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        const response = await page.goto(server.url.href)
        assert.equal(response?.status(), 200)
        const screen = page.getByTestId('packed-screen')
        await expect(screen).toBeVisible()
        await expect(screen).toHaveText('Packed 0')
        await page.getByRole('button', { name: 'Increment' }).click({ timeout: 5000 })
        // Increment is enabled after hydration and updates the count in its click handler.
        assert.notDeepEqual(
          await screen.allTextContents(),
          ['Packed 0'],
          `${output} must update after the click`
        )
        await expect(screen, `${output} must update after the click`).toHaveText(
          'Packed 1'
        )
        assert.deepEqual(errors, [], 'Consumer threw during render in ' + output)
      } finally {
        await server.stop(true)
      }
    }
  } finally {
    await browser.close()
  }
}

export function buildWeb(cwd: string, variant: WebCase) {
  const bin = join(cwd, 'node_modules/.bin')
  const options = {
    cwd,
    // Next must fail on missing build dependencies instead of installing into the fixture.
    env: {
      ...process.env,
      CI: 'true',
      NEXT_TELEMETRY_DISABLED: '1',
      NODE_ENV: 'production',
    },
    stdio: 'inherit' as const,
  }
  execFileSync(join(bin, 'tsc'), ['--noEmit'], options)
  const args = ['build']
  // Exercise the same Next compiler at both boundaries. Next 16 defaults to Turbopack.
  if (
    variant.framework === 'next' &&
    Number(variant.dependencies.next.split('.')[0]) >= 16
  ) {
    args.push('--webpack')
  }
  execFileSync(join(bin, variant.framework), args, options)
  return join(cwd, variant.framework === 'vite' ? 'dist' : 'out')
}
