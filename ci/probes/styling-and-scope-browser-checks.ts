import type { Locator, Page } from '@playwright/test'
import type { Violation } from '../../repo/ci/lib/exceptions'

const componentPath = (name: string) => `packages/thestralui/src/components/${name}.tsx`

// Forced colors can paint a backing rectangle behind glyphs that CSSOM never sees.
// Crop a range to exclude control borders, outlines and other sources of contrast.
async function paintedContrast(label: Locator, graphic = false) {
  await label.scrollIntoViewIfNeeded()
  const box = await label.evaluate((el, graphic) => {
    let rect = el.getBoundingClientRect()
    if (el instanceof HTMLInputElement) {
      const style = getComputedStyle(el)
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const left =
        rect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)
      const height = parseFloat(style.fontSize)
      rect = new DOMRect(
        left,
        rect.top + (rect.height - height) / 2,
        ctx.measureText(el.value).width,
        height
      )
    } else if (!graphic) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node && !node.textContent?.trim()) node = walker.nextNode()
      if (!node) throw Error('Contrast target has no text')
      const range = document.createRange()
      range.selectNodeContents(node)
      rect = range.getBoundingClientRect()
    }
    const x = Math.ceil(rect.x),
      y = Math.ceil(rect.y)
    const width = Math.floor(rect.right) - x,
      height = Math.floor(rect.bottom) - y
    if (width <= 0 || height <= 0) throw Error('Contrast target has no rendered pixels')
    return { x, y, width, height }
  }, graphic)
  const png = await label.page().screenshot({ animations: 'disabled', scale: 'css' })
  return label.page().evaluate(
    async ({ encoded, box }) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + encoded
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const { data } = ctx.getImageData(box.x, box.y, box.width, box.height)
      const linear = (channel: number) => {
        const v = channel / 255
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      const luminance: number[] = []
      for (let i = 0; i < data.length; i += 4) {
        luminance.push(
          0.2126 * linear(data[i]) +
            0.7152 * linear(data[i + 1]) +
            0.0722 * linear(data[i + 2])
        )
      }
      luminance.sort((a, b) => a - b)
      const low = luminance[Math.floor(luminance.length * 0.05)]
      const high = luminance[Math.floor(luminance.length * 0.95)]
      return (high + 0.05) / (low + 0.05)
    },
    { encoded: png.toString('base64'), box }
  )
}

async function visibleFocus(control: Locator) {
  await control.focus()
  return control.evaluate((el) => {
    const style = getComputedStyle(el)
    return (
      el.matches(':focus-visible') &&
      style.outlineStyle === 'solid' &&
      parseFloat(style.outlineWidth) > 0
    )
  })
}

const controls = {
  Button: '#Button',
  Input: '#Input',
  Checkbox: '#Checkbox',
  Switch: '#Switch',
  RadioGroup: '#RadioGroup',
  Select: '[role="combobox"]',
  Tabs: '[role="tab"]',
  Slider: '[role="slider"]',
}

export async function checkForcedColors(page: Page, scheme: 'light' | 'dark') {
  if (!(await page.evaluate(() => matchMedia('(forced-colors: active)').matches))) {
    throw Error('Chromium did not activate forced-colors emulation')
  }
  const violations: Violation[] = []
  await page.keyboard.press('Tab') // establish keyboard focus modality
  for (const [name, selector] of Object.entries(controls)) {
    const control = page.locator(selector)
    const associated = page.locator(`label[for="${name}"]`)
    const label = (await associated.count()) ? associated : control
    if (!(await visibleFocus(control))) {
      violations.push({
        path: componentPath(name),
        rule: 'T-12-focus',
        snippet: scheme + ' keyboard outline',
      })
    }
    const ratio = await paintedContrast(label)
    if (ratio < 4.5)
      violations.push({
        path: componentPath(name),
        rule: 'T-12-contrast',
        snippet: scheme + ' label',
        message: `${name} ${scheme} label paints at ${ratio.toFixed(2)}:1 (requires 4.5:1)`,
      })
  }

  const disabled = page.locator('#disabled')
  const busy = page.locator('#busy[aria-busy="true"] [role="progressbar"] svg')
  if (!(await disabled.isDisabled()) || (await paintedContrast(disabled)) <= 1) {
    violations.push({
      path: componentPath('Button'),
      rule: 'T-12-disabled',
      snippet: scheme + ' disabled label',
    })
  }
  if ((await paintedContrast(busy, true)) <= 1) {
    violations.push({
      path: 'packages/ui/src/components/feedback/spinner/spinner.parts.tsx',
      rule: 'T-12-busy',
      snippet: scheme + ' busy indicator',
    })
  }

  // Compare with the browser's own LinkText resolution in this system palette.
  const link = await page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.color = 'LinkText'
    document.body.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  })
  await page.addStyleTag({
    content: '.consumer-system { color: LinkText; background-color: Canvas }',
  })
  const button = page.locator('#Button')
  await button.evaluate((el) => el.classList.add('consumer-system'))
  if ((await button.evaluate((el) => getComputedStyle(el).color)) !== link) {
    violations.push({
      path: componentPath('Button'),
      rule: 'T-12-consumer',
      snippet: scheme + ' LinkText',
    })
  }
  return violations
}

export async function checkStandalone(page: Page) {
  const button = page.getByRole('button', { name: 'Publish', exact: true })
  const baselinePaint = await button.evaluate((el) => {
    const style = getComputedStyle(el)
    const token = style.getPropertyValue('--background').trim()
    const background = style.backgroundColor
    const display = style.display
    const artifact = Array.from(document.styleSheets).find((sheet) =>
      sheet.href?.endsWith('/thestralui-zero.css')
    )
    if (!artifact) throw Error('The standalone page did not load thestralui-zero.css')
    artifact.disabled = true
    const withoutArtifact = getComputedStyle(el).backgroundColor
    artifact.disabled = false
    return { token, background, display, withoutArtifact }
  })
  const override = await page.addStyleTag({
    content: '.my-btn { --background: #123456 }',
  })
  const background = await button.evaluate((el) => getComputedStyle(el).backgroundColor)
  await override.evaluate((el) => el.parentNode?.removeChild(el))
  const violations: Violation[] = []
  if (
    !baselinePaint.token ||
    baselinePaint.display !== 'flex' ||
    baselinePaint.background === 'rgba(0, 0, 0, 0)' ||
    baselinePaint.background === baselinePaint.withoutArtifact ||
    background !== 'rgb(18, 52, 86)'
  )
    violations.push({
      path: componentPath('Button'),
      rule: 'T-47-token',
      snippet: 'standalone Button base paint and consumer background token',
      message: `expected a painted flex Button honoring --background, got ${JSON.stringify(baselinePaint)} then ${background}`,
    })
  const selectors = await page.evaluate(() => {
    const unrelated = new Set<string>()
    function visit(rules: CSSRuleList) {
      for (const rule of Array.from(rules)) {
        if (
          rule instanceof CSSStyleRule &&
          /\.is_(?:Sheet|Select)(?:[A-Z]|\b)|\.tm-(?:sheet|select)\b|\[data-(?:sheet|select)\b/.test(
            rule.selectorText
          )
        ) {
          unrelated.add(rule.selectorText)
        }
        if ('cssRules' in rule) visit((rule as CSSGroupingRule).cssRules)
        if (rule instanceof CSSImportRule && rule.styleSheet)
          visit(rule.styleSheet.cssRules)
      }
    }
    if (!document.styleSheets.length)
      throw Error('Standalone Button loaded no stylesheets')
    for (const sheet of Array.from(document.styleSheets)) visit(sheet.cssRules)
    return Array.from(unrelated).sort()
  })
  for (const selector of selectors)
    violations.push({
      path: 'tests/consumers/zero-runtime/vite.config.mts',
      rule: 'T-47-family',
      snippet: selector,
    })
  return violations
}

export async function checkCascade(page: Page, layered: boolean) {
  const violations: Violation[] = []
  const button = page.getByRole('button', { name: 'Publish', exact: true })
  if (layered) {
    const embedded = await button.evaluate((el) => {
      const sheets = Array.from(document.styleSheets, (sheet) =>
        Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
      )
      if (!sheets.some((css) => /@layer thestralui\s*\{/.test(css)))
        throw Error('Missing configured thestralui layer')
      const host = document.createElement('section')
      const neighbour = document.createElement('button')
      document.body.append(host, neighbour)
      const root = host.attachShadow({ mode: 'open' })
      const style = document.createElement('style')
      style.textContent = sheets.join('\n')
      const clone = el.cloneNode(true) as HTMLElement
      root.append(style, clone)
      const hostile = document.createElement('style')
      hostile.textContent = 'button { display:none }'
      document.head.append(hostile)
      const isolated =
        getComputedStyle(neighbour).display === 'none' &&
        clone.getBoundingClientRect().height > 0
      hostile.remove()
      host.remove()
      neighbour.remove()
      return isolated
    })
    if (!embedded)
      violations.push({
        path: componentPath('Button'),
        rule: 'T-45-shadow',
        snippet: 'embedded Button versus host display:none',
      })
  }
  // In layered integrations hosts declare the reset first, above it sit the UI layers.
  // The default native button must also survive unlayered host preflight. Verify its
  // actual theme paint before an explicit consumer override can conceal a blank button.
  const reset = layered
    ? '@layer host, thestralui; @layer host { button { all: unset } }'
    : 'button { all: unset; background-color: transparent }'
  await page.evaluate((css) => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.prepend(style)
  }, reset)
  const paint = await button.evaluate((el) => {
    if (!(el instanceof HTMLButtonElement) || !el.matches('.my-btn'))
      throw Error(
        'Expected the public Button to render a native button with the consumer class'
      )
    const probe = document.createElement('span')
    probe.style.backgroundColor = 'var(--background)'
    el.append(probe)
    const expected = getComputedStyle(probe).backgroundColor
    probe.remove()
    return { expected, actual: getComputedStyle(el).backgroundColor }
  })
  if (paint.expected === 'rgba(0, 0, 0, 0)' || paint.actual !== paint.expected) {
    violations.push({
      path: componentPath('Button'),
      rule: layered ? 'T-45-layered-reset-paint' : 'T-45-reset-paint',
      snippet: 'theme background after host reset',
      message: `Expected --background (${paint.expected}) after reset, got ${paint.actual}`,
    })
  }
  const zero = await page.addStyleTag({ content: ':where(.my-btn) { background: red }' })
  if (
    (await button.evaluate((el) => getComputedStyle(el).backgroundColor)) !==
    (layered ? 'rgb(255, 0, 0)' : paint.expected)
  ) {
    violations.push({
      path: componentPath('Button'),
      rule: layered ? 'T-45-layered-zero-specificity' : 'T-45-zero-specificity',
      snippet: 'unlayered :where(.my-btn) background',
    })
  }
  await zero.evaluate((el) => el.parentNode?.removeChild(el))
  await page.addStyleTag({ content: '.my-btn { background: red }' })
  if (
    (await button.evaluate((el) => getComputedStyle(el).backgroundColor)) !==
    'rgb(255, 0, 0)'
  ) {
    violations.push({
      path: componentPath('Button'),
      rule: layered ? 'T-45-layered-app-override' : 'T-45-app-override',
      snippet: 'consumer .my-btn background',
    })
  }
  await page.keyboard.press('Tab')
  if (!(await visibleFocus(button)))
    violations.push({
      path: componentPath('Button'),
      rule: layered ? 'T-45-layered-host-reset' : 'T-45-host-reset',
      snippet: 'keyboard focus after button all:unset',
    })
  return violations
}
