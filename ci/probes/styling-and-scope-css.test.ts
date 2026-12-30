import { expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { proveGateRejection, runCanaryProbe } from './self-test'
import { launchChromium } from './styling-and-scope-chromium'
import { parityFindings } from './styling-and-scope-css-parity.gate'
import { drift } from './styling-and-scope-generated.gate'
import { defaultLayerFindings, layerFindings } from './styling-and-scope-layers.gate'
import { emit } from './styling-and-scope-output'

async function withSheet(css: string, inspect: (file: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'thestralui-css-contract-'))
  try {
    const file = join(dir, 'theme.css')
    await writeFile(file, css)
    await inspect(file)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('S-26 detects an edited artifact after regenerating the fixture config', async () => {
  const config = resolve('tests/consumers/next-turbopack/thestralui.config.ts')
  const css = emit('artifact', config)
  await withSheet(css, async (file) => {
    const regenerated = emit('artifact', config)
    const inspect = async () => drift(file, await readFile(file, 'utf8'), regenerated)
    expect(drift(file, await readFile(file, 'utf8'), regenerated)).toBeEmpty()
    const clean = await runCanaryProbe(inspect)
    await writeFile(file, css + '\n.stale { color: red }')
    const seeded = await inspect()
    expect(drift(file, await readFile(file, 'utf8'), regenerated)[0].rule).toBe(
      'generated-output-drift'
    )
    proveGateRejection(
      'styling-and-scope-generated',
      clean,
      await runCanaryProbe(() => seeded),
      /generated-output-drift/
    )
  })
})

test('S-27 catches a rule escaping the layer through a media block', async () => {
  const css =
    '@import "controls.css" layer(thestralui); @media screen { @layer thestralui { .button { color: white } } }'
  await withSheet(css, async (file) => {
    const inspect = async () => layerFindings(file, await readFile(file, 'utf8'))
    expect(layerFindings(file, await readFile(file, 'utf8'))).toBeEmpty()
    const clean = await runCanaryProbe(inspect)
    await writeFile(file, css + '@media screen { .leaked { color: red } }')
    const seeded = await inspect()
    expect(layerFindings(file, await readFile(file, 'utf8'))[0].rule).toBe(
      'css-outside-thestralui-layer'
    )
    proveGateRejection(
      'styling-and-scope-layers',
      clean,
      await runCanaryProbe(() => seeded),
      /css-outside-thestralui-layer/
    )
    await writeFile(file, '@import "layer(thestralui).css";')
    expect(layerFindings(file, await readFile(file, 'utf8'))[0].rule).toBe(
      'css-outside-thestralui-layer'
    )
  })
})

test('S-27 defaults preserve the host reset and reject unrelated unlayered rules', async () => {
  const browser = await launchChromium()
  try {
    const page = await browser.newPage()
    const file = 'packages/thestralui/src/entries/presets/v6.ts'
    const css = emit('layer', 'v6')
    const layered = emit('layer', 'v6', 'thestralui')
    const inspect = async (input: string, configured = layered) =>
      (await defaultLayerFindings(page, file, input, configured)).map((v) => v.rule)
    expect(await inspect(css)).toEqual([])
    expect(await inspect(layered)).toContain('default-host-box-sizing')
    expect(await inspect(css + '* { box-sizing: border-box }')).toContain(
      'default-host-box-sizing'
    )
    const leaked = '.unrelated { color: red }'
    expect(await inspect(css + leaked, layered.replace(/}\s*$/, leaked + '}'))).toContain(
      'default-css-outside-thestralui-layer'
    )
    expect(await inspect(css + ':root { --extra: 1 }')).toContain('default-layer-parity')
    expect(
      await inspect(css.replace('var(--color)!important', 'var(--color)'))
    ).toContain('default-contrast-priority')
  } finally {
    await browser.close()
  }
}, 60000)

test('the generated CSS registry leaves SVG paint registered on the common style path', async () => {
  const { cssStyleProps } =
    await import('../../packages/core/src/style/vocabulary/cssStyleProps')
  const { stylePropsAll } =
    await import('../../packages/thestralui/src/setup/properties/validStyleProps')
  for (const key of ['fill', 'stroke', 'strokeWidth'] as const) {
    expect(key in cssStyleProps).toBe(false)
    expect(stylePropsAll[key]).toBe(true)
  }
})

test('T-46 catches a wrong scheme value and a native face in web CSS', async () => {
  const css = `:root { --token: #fff; --color: var(--token) }
    :root.t_light { --color: var(--token) }
    :root.t_dark { --color: #000 }
    @media (prefers-color-scheme: dark) { :root { --color: #000 } }`
  const browser = await launchChromium()
  try {
    const page = await browser.newPage()
    const runtime = {
      tokens: { '--token': '#fff' },
      themes: { light: { '--color': '#fff' }, dark: { '--color': '#000' } },
      classes: {},
      nativeFace: 'NativeFaceProbe',
    }
    await withSheet(css, async (file) => {
      const inspect = async () =>
        parityFindings(page, file, { ...runtime, css: await readFile(file, 'utf8') })
      expect(await inspect()).toBeEmpty()
      const clean = await runCanaryProbe(inspect)
      await writeFile(
        file,
        css + ':root.t_dark { --color: #888; --f-face: NativeFaceProbe }'
      )
      const findings = await inspect()
      proveGateRejection(
        'styling-and-scope-css-parity',
        clean,
        await runCanaryProbe(() => findings),
        /css-runtime-value/
      )
      expect(findings.map((v) => v.rule).sort()).toEqual([
        'css-runtime-value',
        'css-runtime-value',
        'native-face-in-web-css',
      ])
      expect(findings.find((v) => v.rule === 'css-runtime-value')?.snippet).toContain(
        'explicit light OS dark --color'
      )
      await writeFile(
        file,
        css.replace(':root.t_light { --color: var(--token) }', '') +
          '@media (prefers-color-scheme: dark) { :root { --token: #f00 } }'
      )
      const opposite = await inspect()
      expect(
        opposite.some((v) => v.snippet.startsWith('explicit dark OS light --color'))
      ).toBe(true)
      expect(
        opposite.some((v) => v.snippet.startsWith('system dark tokens --token'))
      ).toBe(true)
    })
  } finally {
    await browser.close()
  }
})

test('a consumer font face overrides the published weight in either import order', async () => {
  const inter = await readFile('packages/content/fonts/inter/css/400.css', 'utf8')
  const alternate = await readFile(
    'packages/content/fonts/nohemi/sources/Nohemi-Regular.ttf'
  )
  const consumer = `@font-face {
    font-family: 'Inter';
    font-weight: 400;
    src: url(data:font/ttf;base64,${alternate.toString('base64')});
  }`
  const browser = await launchChromium()
  try {
    const page = await browser.newPage()
    // The computed family and weight are identical, so compare actual glyph widths.
    const width = async (css: string) => {
      await page.setContent(
        `<style>${css}</style><span style="font: 400 32px Inter">Wide minimum 0123</span>`
      )
      return page.locator('span').evaluate(async (span) => {
        await document.fonts.load('400 32px Inter')
        return span.getBoundingClientRect().width
      })
    }
    const expected = await width(consumer)
    expect(await width(inter)).not.toBe(expected)
    expect(await width(inter + consumer)).toBe(expected)
    expect(await width(consumer + inter)).toBe(expected)
  } finally {
    await browser.close()
  }
})
