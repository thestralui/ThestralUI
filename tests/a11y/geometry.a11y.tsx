import { expect, test, type Locator, type Page } from '@playwright/test'
import { catalog } from './catalog'
import type { Violation } from '../../../../scripts/lib/exceptions'
import { reportFindings } from './findings'
import { tabStopKey } from './keys'

async function openCase(page: Page, name: string) {
  await page.goto(`/?test=${name}&animationDriver=css`)
  await expect(page.locator(`[data-test-app-case="${name}"]`)).toBeAttached()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
}

async function reflowIssues(
  page: Page,
  control: Locator,
  focusable: boolean,
  value?: string
) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  )
  const issues = overflow > 1 ? ['horizontal overflow'] : []
  if (!(await control.isVisible())) return [...issues, 'hidden control']
  const geometry = await control.evaluate((el) => {
    // Vertical scrolling is expected at 400%. Horizontal scrolling to find the control is not.
    el.scrollIntoView({ block: 'center', inline: 'nearest' })
    const r = el.getBoundingClientRect()
    const x = Math.min(r.right, innerWidth) - Math.max(r.left, 0)
    const y = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
    const hit = document.elementFromPoint(
      Math.max(0, r.left) + x / 2,
      Math.max(0, r.top) + y / 2
    )
    return {
      reachable:
        x > 0 &&
        y > 0 &&
        r.left >= -1 &&
        r.right <= innerWidth + 1 &&
        !!hit &&
        el.contains(hit),
      focused: document.activeElement === el,
    }
  })
  if (!geometry.reachable) issues.push('unreachable control')
  if (focusable && !geometry.focused) issues.push('lost focus')
  if (value !== undefined && (await control.inputValue()) !== value)
    issues.push('lost input value')
  return issues
}

const primary = {
  Dialog: 'button:has-text("Show Dialog")',
  Popover: 'button[aria-haspopup]',
  Select: '[role="combobox"]',
  Sheet: 'button:has-text("Open")',
  Tabs: '[role="tab"][aria-selected="true"]',
  Toast: '[data-testid="toast-show-button"]',
  Forms: 'input[type="email"]',
  ListItem: '[role="listitem"],li',
}

for (const [name, selector] of Object.entries(primary)) {
  test(`T-13 ${name} preserves reflow, focus and input`, async ({ page }) => {
    await openCase(page, name + 'Fixture')
    const control = page.locator(selector).first()
    await expect(control).toBeVisible()
    const focusable = name !== 'ListItem' // The list contains static rows.
    if (focusable) {
      await control.focus()
      await expect(control).toBeFocused()
    }
    const value = name === 'Forms' ? 'reflow@example.org' : undefined
    if (value !== undefined) await control.fill(value)
    const findings: Violation[] = []
    for (const [width, height, zoom] of [
      [320, 700, 1],
      [1280, 900, 2],
      [1280, 900, 4],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate((scale) => {
        document.documentElement.style.zoom = String(scale)
        return new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        })
      }, zoom)
      for (const issue of await reflowIssues(page, control, focusable, value)) {
        findings.push({
          path: `code/test-app/src/families/${name}Fixture.tsx`,
          rule: 'T-13/reflow',
          snippet: `${width}px ${zoom}x | ${issue}`,
        })
      }
    }
    await reportFindings(findings)
  })
}

test('T-13 detects overflow, clipping, lost focus and changed input in a temporary page', async ({
  page,
}) => {
  // standards mode, like the test app: quirks mode reports no document overflow
  await page.setContent(
    '<!doctype html><input aria-label="Email" value="typed"><div></div>'
  )
  const field = page.locator('input')
  await field.focus()
  expect(await reflowIssues(page, field, true, 'typed')).toEqual([])
  await page.locator('div').evaluate((el) => {
    el.style.cssText = 'position:absolute;inset:0;width:200vw;background:white'
  })
  await field.evaluate((el: HTMLInputElement) => {
    el.blur()
    el.value = ''
  })
  expect(await reflowIssues(page, field, true, 'typed')).toEqual([
    'horizontal overflow',
    'unreachable control',
    'lost focus',
    'lost input value',
  ])
})

async function targetIssues(control: Locator, minimum: number) {
  // Firefox's projected viewport coordinates can lose precision at fractional origins.
  const box = await control.evaluate((element) => {
    if (!element.getClientRects().length) return null
    const { width, height } = element.getBoundingClientRect()
    return { width, height }
  })
  if (!box) throw Error('Touch target does not have a bounding box')
  return box.width < minimum || box.height < minimum
    ? `${box.width} × ${box.height} CSS px (minimum ${minimum})`
    : undefined
}

test.describe('touch pointer', () => {
  test.use({ hasTouch: true })

  test('T-14 checks every named size and the default for seven pressable families', async ({
    page,
  }) => {
    await openCase(page, 'ControlSizesCase')
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
    const findings: Violation[] = []
    const families = ['button', 'checkbox', 'switch', 'radio', 'slider', 'tab', 'toggle']
    for (const size of ['default', 'xs', 'sm', 'md', 'lg', 'xl']) {
      const results = await Promise.all(
        families.map(async (family) => {
          const id = `sizes-${family}-${size}`
          const locator = page.getByTestId(id)
          await expect(locator).toBeVisible()
          const issue = await targetIssues(locator, 24)
          if (issue)
            return {
              path: 'code/test-app/src/usecases/ControlSizesCase.tsx',
              rule: 'T-14/touch-target',
              snippet: id,
              message: `${id}: ${issue}`,
            }
        })
      )
      for (const result of results) {
        if (result) findings.push(result)
      }
    }
    await reportFindings(findings)
  })

  test('T-14 rejects a 23px high target in a temporary page', async ({ page }) => {
    await page.setContent(
      '<button style="position:absolute;left:1006.8833px;width:24px;height:24px;padding:0">+</button>'
    )
    const target = page.getByRole('button')
    expect(await targetIssues(target, 24)).toBeUndefined()
    await target.evaluate((el) => {
      el.style.height = '23px'
    })
    expect(await targetIssues(target, 24)).toContain('24 × 23')
    await target.evaluate((el) => {
      el.style.height = '23.5px'
      el.style.transform = 'scaleX(0.5)'
    })
    expect(await targetIssues(target, 24)).toContain('12 × 23.5')
  })
})

function captureFocusStyles() {
  const ring = (el: Element) => {
    const style = getComputedStyle(el)
    const transparent = (color: string) =>
      color === 'transparent' || /rgba\([^)]*,\s*0\)/.test(color)
    const hasOutline =
      !['none', 'hidden'].includes(style.outlineStyle) &&
      Number.parseFloat(style.outlineWidth) > 0 &&
      !transparent(style.outlineColor)
    const hasShadow =
      style.boxShadow !== 'none' &&
      style.boxShadow.split(/,(?![^()]*\))/).some((shadow) => !transparent(shadow))
    return {
      outline: hasOutline ? style.outline : '',
      shadow: hasShadow ? style.boxShadow : '',
    }
  }
  const stops = document.querySelectorAll(
    'button,a[href],input,textarea,select,summary,[contenteditable],[tabindex]'
  )
  const previous = document.activeElement
  const before = new WeakMap(Array.from(stops, (el) => [el, ring(el)] as const))
  return () => {
    const el = document.activeElement
    if (!el || el === document.body || el === document.documentElement) return null
    const parts: string[] = []
    for (
      let node: Element | null = el;
      node && node !== document.body;
      node = node.parentElement
    ) {
      const index = Array.from(node.parentElement!.children).indexOf(node) + 1
      parts.unshift(`${node.localName}:nth-child(${index})`)
    }
    const after = ring(el)
    const differsFromRest = (resting: ReturnType<typeof ring> | undefined) =>
      Boolean(
        (after.outline && after.outline !== resting?.outline) ||
        (after.shadow && after.shadow !== resting?.shadow)
      )
    let visible = differsFromRest(before.get(el))
    // A one-stop focus trap can wrap to the already-focused element. Its
    // pre-Tab paint then includes the ring. Sample its actual unfocused paint.
    if (
      !visible &&
      (after.outline || after.shadow) &&
      el === previous &&
      el instanceof HTMLElement
    ) {
      el.blur()
      if (el.isConnected && document.activeElement !== el) {
        visible = differsFromRest(ring(el))
        el.focus({ preventScroll: true })
        if (document.activeElement !== el) throw Error('Could not restore the Tab stop')
      }
    }
    return { identity: parts.join(' > '), visible }
  }
}

async function focusIssues(page: Page, tabKey: string) {
  const findings: string[] = []
  const visited = new Set<string>()
  for (;;) {
    const styles = await page.evaluateHandle(captureFocusStyles)
    try {
      await page.keyboard.press(tabStopKey(page, tabKey))
      const focused = await styles.evaluate(async (read) => {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        })
        return read()
      })
      if (!focused || visited.has(focused.identity)) break
      visited.add(focused.identity)
      if (!focused.visible) findings.push(focused.identity)
    } finally {
      await styles.dispose()
    }
  }
  return { findings, visited: visited.size }
}

for (const { name, path } of catalog) {
  test(`T-22 ${name} shows a ring at each keyboard Tab stop`, async ({ page }) => {
    await openCase(page, name)
    const { findings, visited } = await focusIssues(page, 'Tab')
    expect(
      visited,
      'The shell theme button is a keyboard stop on every fixture'
    ).toBeGreaterThan(0)
    await reportFindings(
      findings.map((snippet) => ({
        path,
        rule: 'T-22/focus-ring',
        snippet,
      }))
    )
  })
}

test('T-22 rejects an invisible focused outline and an unchanged resting shadow', async ({
  page,
}) => {
  const markup =
    '<style>button{box-shadow:0 0 2px black}button:focus-visible{outline:2px solid red}</style><button>Save</button>'
  await page.setContent(markup)
  expect(await focusIssues(page, 'Tab')).toEqual({ findings: [], visited: 1 })
  await page.setContent(markup.replace('2px solid red', '2px solid transparent'))
  const result = await focusIssues(page, 'Tab')
  expect(result.visited).toBe(1)
  expect(result.findings).toHaveLength(1)
})

test('T-22 measures the focus ring when Tab stays on the same control', async ({
  page,
}) => {
  await page.setContent(
    '<style>button{box-shadow:0 0 2px black}button:focus{outline:2px solid red}</style><button>Save</button>'
  )
  const button = page.getByRole('button')
  await button.evaluate((el) => {
    el.addEventListener('keydown', (event) => {
      if (event instanceof KeyboardEvent && event.key === 'Tab') event.preventDefault()
    })
  })
  await button.focus()
  expect(await focusIssues(page, 'Tab')).toEqual({ findings: [], visited: 1 })
  await button.evaluate((el) => {
    el.style.outlineColor = 'transparent'
  })
  const result = await focusIssues(page, 'Tab')
  expect(result.visited).toBe(1)
  expect(result.findings).toHaveLength(1)
  await expect(button).toBeFocused()
})
