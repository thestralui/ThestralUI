import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Gate } from './run'
import { buildBrowserPages } from './styling-and-scope-browser-build'
import {
  checkCascade,
  checkForcedColors,
  checkStandalone,
} from './styling-and-scope-browser-checks'
import { launchChromium } from './styling-and-scope-chromium'

export async function inspectBrowserPages(
  standalone: string,
  controls: string,
  layered: string
) {
  const browser = await launchChromium()
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 900 },
      deviceScaleFactor: 1,
    })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    // Serve the exact production bytes at their public paths without occupying a port.
    await page.route('http://*.styling-and-scope.test/**', async (route) => {
      const url = new URL(route.request().url())
      const dir =
        url.hostname === 'controls.styling-and-scope.test'
          ? controls
          : url.hostname === 'layered.styling-and-scope.test'
            ? layered
            : standalone
      await route.fulfill({
        path: join(dir, url.pathname === '/' ? 'index.html' : url.pathname),
      })
    })
    await page.goto('http://standalone.styling-and-scope.test/')
    await page.getByRole('button', { name: 'Publish', exact: true }).waitFor()
    const violations = await checkStandalone(page)
    const controlsUrl =
      'http://controls.styling-and-scope.test/.thestralui/rules/controls.html'
    await page.goto(controlsUrl)
    await page.getByRole('slider').waitFor()
    violations.push(...(await checkCascade(page, false)))
    await page.goto(
      'http://layered.styling-and-scope.test/.thestralui/rules/controls.html'
    )
    await page.getByRole('slider').waitFor()
    violations.push(...(await checkCascade(page, true)))
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({
        colorScheme,
        forcedColors: 'active',
        reducedMotion: 'reduce',
      })
      await page.goto(controlsUrl)
      await page.getByRole('slider').waitFor()
      violations.push(...(await checkForcedColors(page, colorScheme)))
    }
    if (errors.length) throw Error(errors.join('\n'))
    return violations
  } finally {
    await browser.close()
  }
}

export default {
  name: 'styling-and-scope-browser',
  description:
    'Check forced-color paint, host cascade and standalone Button styles in Chromium.',
  async run() {
    const root = await mkdtemp(join(tmpdir(), 'thestralui-styling-and-scope-browser-'))
    try {
      await buildBrowserPages(root)
      const violations = await inspectBrowserPages(
        join(root, 'standalone'),
        join(root, 'controls'),
        join(root, 'layered')
      )
      return {
        violations,
        notes: [
          'Eight controls in light and dark forced colors, plus a compiled Button-only island.',
        ],
      }
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  },
} satisfies Gate
