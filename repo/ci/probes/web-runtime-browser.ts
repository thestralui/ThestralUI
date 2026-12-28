import type { Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readdir, rm, symlink } from 'node:fs/promises'
import { arch, cpus, release, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const throttle = 4
const cycles = 24
const scrollSamples = 40

export async function withRuntimeBuild<T>(run: (dir: string) => Promise<T>) {
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-web-runtime-'))
  try {
    // The compiler writes .thestralui under its project root. Keep both the cache and bundle temporary.
    const testApp = resolve('apps/harness')
    for (const name of [
      'src',
      'package.json',
      'babel.config.js',
      'thestralui.build.ts',
      'index.html',
    ]) {
      await symlink(join(testApp, name), join(dir, name))
    }
    await symlink(resolve('node_modules'), join(dir, 'node_modules'), 'dir')
    const output = join(dir, 'dist')
    execFileSync(
      'node',
      [
        resolve('node_modules/.bin/webpack'),
        '--config',
        join(testApp, 'webpack.config.js'),
        '--context',
        dir,
        '--entry-reset',
        '--entry',
        resolve('repo/ci/probes/fixtures/runtime/entry.tsx'),
        '--no-devtool',
        '--output-path',
        output,
        '--stats=errors-only',
      ],
      { cwd: dir, env: { ...process.env, NODE_ENV: 'production' } }
    )
    return await run(output)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

declare global {
  interface Window {
    __runtimeCommits: number
    __productionRenderer: boolean
  }
}

export function p95(samples: number[]) {
  if (!samples.length || !samples.every((value) => Number.isFinite(value) && value >= 0))
    throw Error('Invalid runtime samples')
  return samples.sort((a, b) => a - b)[Math.ceil(samples.length * 0.95) - 1]!
}

// Start the clock inside the document, outside Playwright's transport and actionability waits.
async function interactionCycles(page: Page, count: number) {
  return page.evaluate(async (count) => {
    const frame = () => new Promise<number>(requestAnimationFrame)
    const element = (id: string) => {
      const el = document.getElementById(id)
      if (!el) throw Error('Missing interaction target ' + id)
      return el
    }
    const change = async (action: () => void, changed: () => boolean, label: string) => {
      const start = performance.now()
      action()
      do {
        await frame()
        if (changed()) return performance.now() - start
      } while (performance.now() - start < 10_000)
      throw Error(label + ' did not update the rendered UI')
    }
    const mounts: number[] = []
    const typing: number[] = []
    const themes: number[] = []
    const presses: number[] = []
    let maxCommits = 0
    for (let i = 0; i < count; i++) {
      mounts.push(
        await change(
          () => element('mount').click(),
          () =>
            !!document.querySelector('input#Station') &&
            element('matches').textContent === '5000',
          'Mount StressPage'
        )
      )
      const input = element('search') as HTMLInputElement
      const commits = window.__runtimeCommits
      // Use the DOM setter to mirror native input and allow React's value tracker to observe it.
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )!.set!
      const search = i % 2 ? '5000' : '4999'
      typing.push(
        await change(
          () => {
            setter.call(input, search)
            input.dispatchEvent(new InputEvent('input', { bubbles: true, data: search }))
          },
          () =>
            element('matches').textContent === '1' &&
            !!document.querySelector('[data-catalog-row="Event ' + search + '"]'),
          'Filter catalog'
        )
      )
      const delta = window.__runtimeCommits - commits
      if (delta < 1) throw Error('Typing did not produce an observed React commit')
      maxCommits = Math.max(maxCommits, delta)

      for (const [button, swatch, samples] of [
        ['theme', 'theme-swatch', themes],
        ['press', 'press', presses],
      ] as const) {
        const color = getComputedStyle(element(swatch)).backgroundColor
        samples.push(
          await change(
            () => element(button).click(),
            () => color !== getComputedStyle(element(swatch)).backgroundColor,
            button
          )
        )
      }
      await change(
        () => element('mount').click(),
        () => !document.getElementById('search'),
        'Unmount StressPage'
      )
    }
    return { mounts, typing, themes, presses, maxCommits }
  }, count)
}

async function measureTrial(url: string) {
  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 850 },
      reducedMotion: 'no-preference',
    })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(() => {
      window.__runtimeCommits = 0
      Object.assign(window, {
        __REACT_DEVTOOLS_GLOBAL_HOOK__: {
          supportsFiber: true,
          inject(renderer: { bundleType: number }) {
            window.__productionRenderer = renderer.bundleType === 0
            return 1
          },
          onCommitFiberRoot() {
            window.__runtimeCommits++
          },
          onCommitFiberUnmount() {},
          checkDCE() {},
        },
      })
    })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
    await page.goto(url + '?animationDriver=motion')
    await page.locator('#mount').waitFor()
    if (!(await page.evaluate(() => window.__productionRenderer)))
      throw Error('Expected the production React renderer')
    await interactionCycles(page, 1)
    const heap = async () => {
      await cdp.send('HeapProfiler.collectGarbage')
      return (await cdp.send('Runtime.getHeapUsage')).usedSize
    }
    const before = await heap()
    const samples = await interactionCycles(page, cycles)
    const heapGrowthKiB = Math.max(0, ((await heap()) - before) / 1024)
    await page.locator('#mount').click()
    const grid = page.getByTestId('catalog')
    await grid.locator('[data-catalog-row="Event 1"]').waitFor()
    const scroll = await grid.evaluate(async (el, count) => {
      const timings: number[] = []
      const mounted = () => el.querySelectorAll('[data-catalog-row]').length
      let peak = mounted()
      if (el.scrollHeight <= el.clientHeight) throw Error('Catalog does not scroll')
      for (let i = 1; i <= count; i++) {
        const start = performance.now()
        el.scrollTop = ((el.scrollHeight - el.clientHeight) * i) / count
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        timings.push(performance.now() - start)
        peak = Math.max(peak, mounted())
      }
      return { timings, peak }
    }, scrollSamples)
    await grid.locator('[data-catalog-row="Event 5000"]').waitFor()
    await page.locator('#mount').click()
    const intervals = await page
      .getByTestId('motion-linked-trigger')
      .evaluate(async (el) => {
        if (!(el instanceof HTMLElement)) throw Error('Expected a motion trigger button')
        const node = document.querySelector('[data-testid="motion-linked-first"]')!
        const run = document.querySelector('[data-testid="motion-linked-run"]')!
        const frames: number[] = []
        for (let i = 0; i < 6; i++) {
          let last = await new Promise<number>(requestAnimationFrame)
          const start = last
          const prior = getComputedStyle(node).transform
          const completed = run.textContent
          let movedDuringAnimation = false
          el.click()
          while (run.textContent === completed) {
            const time = await new Promise<number>(requestAnimationFrame)
            if (time - start > 5000) throw Error('Linked animation did not finish')
            if (
              run.textContent === completed &&
              getComputedStyle(node).transform !== prior
            )
              movedDuringAnimation = true
            frames.push(time - last)
            last = time
          }
          if (!movedDuringAnimation || getComputedStyle(node).transform === prior)
            throw Error('Linked node did not deliver animated frames')
        }
        return frames
      })
    if (errors.length) throw Error('Test-app page errors: ' + errors.join('\n'))
    const metrics = {
      openStressPageP95Ms: p95(samples.mounts),
      typingP95Ms: p95(samples.typing),
      typingMaxCommits: samples.maxCommits,
      themeSwitchP95Ms: p95(samples.themes),
      pressToStyleP95Ms: p95(samples.presses),
      scrollTwoFramesP95Ms: p95(scroll.timings),
      peakRows: scroll.peak,
      heapGrowthKiB,
      motionFrameP95Ms: p95(intervals),
    }
    const system = {
      processor: cpus()[0]!.model,
      platform: process.platform,
      arch: arch(),
      os: release(),
      browser: browser.version(),
      throttle,
      dataset: 5000,
      mountCycles: cycles,
      scrollSamples,
    }
    return { metrics, system }
  } finally {
    await browser.close()
  }
}

export async function measureTrials(dir: string, count: number) {
  const files = new Set(await readdir(dir))
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const name = new URL(request.url).pathname.slice(1) || 'index.html'
      return files.has(name)
        ? new Response(Bun.file(join(dir, name)))
        : new Response(null, { status: 404 })
    },
  })
  try {
    const trials = []
    for (let i = 0; i < count; i++) trials.push(await measureTrial(server.url.href))
    return trials
  } finally {
    await server.stop(true)
  }
}
