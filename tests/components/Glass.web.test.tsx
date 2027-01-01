import '@testing-library/jest-dom'
import { renderToString } from 'react-dom/server'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Glass, type GlassProps } from 'thestralui/glass'
import { GlassButton } from 'thestralui/glass/action'
import { GlassBackdrop, PageIndicator } from 'thestralui/glass/native'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const env = {
  reduced: false,
  blur: true,
  filterList: true,
  listeners: new Set<() => void>(),
}
const originalMatchMedia = window.matchMedia
window.matchMedia = (query: string) =>
  query !== '(prefers-reduced-transparency: reduce)'
    ? originalMatchMedia(query)
    : ({
        get matches() {
          return env.reduced
        },
        addEventListener: (_: string, cb: () => void) => env.listeners.add(cb),
        removeEventListener: (_: string, cb: () => void) => env.listeners.delete(cb),
      } as unknown as MediaQueryList)
globalThis.CSS = {
  ...globalThis.CSS,
  supports: (property: string) =>
    env.blur &&
    (property.endsWith('backdrop-filter') ||
      (env.filterList && property.includes('(backdrop-filter:'))),
} as typeof CSS

const base = getDefaultThestralUIConfig()
const conf = createThestralUI({
  ...base,
  themes: {
    ...base.themes,
    light: {
      ...base.themes.light,
      background: '#d8c8e8',
      ink: '#141315',
      'accent-background': '#321f65',
      'accent-color': '#f8f7ff',
    },
    dark: { ...base.themes.dark, background: '#392e50', ink: '#f6f6f6' },
  },
})

// atomic styles live in stylesheet rules, so read the declarations that match the element
function declared(element: Element, property: string) {
  const values: string[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    for (const rule of Array.from(sheet.cssRules) as CSSStyleRule[]) {
      if (rule.selectorText && element.matches(rule.selectorText)) {
        const value = rule.style.getPropertyValue(property)
        if (value) values.push(value)
      }
    }
  }
  return values.concat((element as HTMLElement).style.getPropertyValue(property) || [])
}

// jsdom exposes the theme variable and its root color alias separately.
function themeColor(glass: Element, token: string) {
  const scope = glass.closest('.t_light, .t_dark')!
  const value = getComputedStyle(scope).getPropertyValue(token).trim()
  const alias = /^var\((--[\w-]+)\)$/.exec(value)
  return alias
    ? getComputedStyle(document.documentElement).getPropertyValue(alias[1]).trim()
    : value
}

function renderGlass(props: GlassProps = {}, theme = 'light') {
  return render(
    <ThestralUIProvider config={conf} defaultTheme={theme}>
      <Glass.Group data-testid="group" spacing="4">
        <Glass data-testid="glass" borderRadius="4" padding="4" {...props}>
          <span>Now playing</span>
        </Glass>
      </Glass.Group>
    </ThestralUIProvider>
  )
}

afterEach(() => {
  env.reduced = false
  env.blur = true
  env.filterList = true
})

test('web backdrop media and foreground controls paint as ordered siblings', () => {
  const activate = vi.fn()
  const { getByRole } = render(
    <GlassBackdrop content={<img alt="Harbour" />}>
      <button type="button" onClick={activate}>
        Play
      </button>
    </GlassBackdrop>
  )
  const media = getByRole('img', { name: 'Harbour' })
  const play = getByRole('button', { name: 'Play' })
  expect(media.nextElementSibling).toBe(play)
  fireEvent.click(play)
  expect(activate).toHaveBeenCalledOnce()
})

test.each([
  { name: 'omitted', overrides: {} },
  { name: 'undefined', overrides: { opacity: undefined } },
])(
  'interactive Glass keeps feedback, edges and label on one target with $name opacity',
  async ({ overrides }) => {
    const activate = vi.fn()
    const { getByTestId, getByText } = renderGlass({
      interactive: true,
      ...overrides,
      role: 'button',
      onPress: activate,
      disableClassName: true,
      borderWidth: 2,
      borderColor: 'ink',
    })
    const control = getByTestId('glass')
    expect(control).toHaveAttribute('data-pressable')
    expect(getByText('Now playing').parentElement).toBe(control)
    await waitFor(() => expect(control.style.borderTopWidth).toBe('2px'))
    fireEvent.mouseEnter(control)
    expect(control.style.opacity).toBe('0.92')
    fireEvent.mouseDown(control, { button: 0 })
    expect(control.style.opacity).toBe('0.8')
    expect(getComputedStyle(control).borderTopWidth).toBe('2px')
    fireEvent.mouseLeave(control)
    fireEvent.mouseUp(document.body, { button: 0 })
    expect(control.style.opacity).not.toBe('0.8')
    expect(activate).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Tab' })
    fireEvent.focus(control)
    expect(control.style.outlineWidth).toBe('2px')
  }
)

test('web Glass clips its content and filter on one directional shape', () => {
  const { getByTestId, getByText } = renderGlass({
    borderRadius: undefined,
    direction: 'rtl',
    borderTopStartRadius: 24,
    borderTopEndRadius: 8,
  })
  const glass = getByTestId('glass')
  expect(getByText('Now playing').parentElement).toBe(glass)
  expect(declared(glass, 'border-start-start-radius')).toEqual(['24px'])
  expect(declared(glass, 'border-start-end-radius')).toEqual(['8px'])
  expect(getComputedStyle(glass).overflow).toBe('hidden')
})

test('web Glass blurs the backdrop and tints it with the surface token', () => {
  const { getByTestId, getByText } = renderGlass({ tint: 'background' })
  const glass = getByTestId('glass')
  expect(glass.parentElement).toBe(getByTestId('group'))
  expect(getByTestId('group')).not.toHaveAttribute('spacing')
  expect(declared(glass, 'backdrop-filter').join()).toContain('blur(')
  expect(declared(glass, 'background-color').length).toBeGreaterThan(0)
  expect(declared(glass, 'background-color')).toEqual(['var(--background)'])
  expect(themeColor(glass, '--background')).toBe('#d8c8e8')
  expect(getByText('Now playing').parentElement).toBe(glass)
  expect(glass).not.toHaveAttribute('role')
})

test('web Glass blurs the backdrop behind its children', () => {
  const { getByTestId, getByText } = renderGlass()
  const glass = getByTestId('glass')
  // the group is a plain layout container on web
  expect(glass.parentElement).toBe(getByTestId('group'))
  expect(getByTestId('group')).not.toHaveAttribute('spacing')
  expect(declared(glass, 'backdrop-filter').join()).toContain('blur(')
  expect(declared(glass, 'background-color').length).toBeGreaterThan(0)
  expect(getByText('Now playing').parentElement).toBe(glass)
  // no role or extra accessible node of its own
  expect(glass).not.toHaveAttribute('role')
})

test.each([
  ['light', 'rgba(255,255,255,0.6)'],
  ['dark', 'rgba(0,0,0,0.6)'],
])('regular glass follows the default %s text palette', (theme, expected) => {
  const { getByTestId } = renderGlass({}, theme)
  const background = getComputedStyle(getByTestId('glass')).backgroundColor
  expect(background.replaceAll(' ', '')).toBe(expected)
})

const regularPass = `blur(${24 / Math.SQRT2}px)`

test('a browser with single-filter support still frosts the backdrop', () => {
  env.filterList = false
  const { getByTestId } = renderGlass()
  expect(declared(getByTestId('glass'), 'backdrop-filter')).toEqual(['blur(24px)'])
})

test.each([
  ['regular', 'blur(24px)', 'rgba(0,0,0,0.6)'],
  ['clear', 'blur(8px)', 'rgba(255,255,255,0.25)'],
] as const)(
  '%s preserves dark theme foreground contrast over an unamplified backdrop',
  (glassStyle, filter, fill) => {
    // This browser supports a single blur filter but cannot combine it with saturation.
    env.filterList = false
    const { getByTestId } = renderGlass({ glassStyle, surface: 'ink' }, 'dark')
    const glass = getByTestId('glass')
    expect(declared(glass, 'backdrop-filter')).toEqual([filter])
    expect(getComputedStyle(glass).backgroundColor.replaceAll(' ', '')).toBe(fill)
  }
)

test.each([
  ['regular', `${regularPass} ${regularPass} saturate(1.4)`, 'rgba(0,0,0,0.6)'],
  ['clear', 'blur(8px) saturate(1.25)', 'rgba(255,255,255,0.25)'],
] as const)(
  '%s saturates its blurred backdrop beneath the highlight',
  (glassStyle, filter, fill) => {
    const { getByTestId } = renderGlass({ glassStyle, surface: 'ink' }, 'dark')
    const glass = getByTestId('glass')
    expect(declared(glass, 'backdrop-filter')).toEqual([filter])
    expect(getComputedStyle(glass).borderTopWidth).toBe('1px')
    expect(getComputedStyle(glass).backgroundColor.replaceAll(' ', '')).toBe(fill)
  }
)

test.each(['light', 'dark'])(
  'an explicit tint retains its theme token and alpha in %s',
  (theme) => {
    const { getByTestId } = renderGlass({ tint: 'ink/80' }, theme)
    expect(declared(getByTestId('glass'), 'background-color')).toEqual([
      'color-mix(in srgb, var(--ink) 80%, transparent)',
    ])
    expect(themeColor(getByTestId('glass'), '--ink')).toBe(
      theme === 'light' ? '#141315' : '#f6f6f6'
    )
  }
)

test('prefers-reduced-transparency renders the solid surface and follows changes', () => {
  env.reduced = true
  const { getByTestId } = renderGlass()
  expect(declared(getByTestId('glass'), 'backdrop-filter')).toEqual([])
  expect(declared(getByTestId('glass'), 'background-color')).toEqual([
    'var(--background)',
  ])
  expect(themeColor(getByTestId('glass'), '--background')).toBe('#d8c8e8')
  act(() => {
    env.reduced = false
    env.listeners.forEach((cb) => cb())
  })
  expect(declared(getByTestId('glass'), 'backdrop-filter').join()).toContain('blur(')
})

test('browsers without backdrop-filter get the solid surface', () => {
  env.blur = false
  const { getByTestId } = renderGlass({ tint: 'color/50', surface: 'ink' }, 'dark')
  const glass = getByTestId('glass')
  expect(declared(glass, 'backdrop-filter')).toEqual([])
  expect(declared(glass, 'background-color').length).toBeGreaterThan(0)
  expect(declared(glass, 'background-color')).toEqual(['var(--ink)'])
  expect(themeColor(glass, '--ink')).toBe('#f6f6f6')
})

test.each([
  ['regular', `${regularPass} ${regularPass} saturate(1.4)`, 'rgba(255,255,255,0.6)'],
  ['clear', 'blur(8px) saturate(1.25)', 'rgba(255,255,255,0.25)'],
] as const)(
  '%s keeps its white fill in a colored light theme',
  (glassStyle, filter, fill) => {
    const { getByTestId } = renderGlass({ glassStyle }, 'light')
    const glass = getByTestId('glass')
    expect(declared(glass, 'backdrop-filter')).toEqual([filter])
    expect(getComputedStyle(glass).borderTopWidth).toBe('1px')
    expect(getComputedStyle(glass).backgroundColor.replaceAll(' ', '')).toBe(fill)
  }
)

test('reduced transparency draws the dark theme background', () => {
  env.reduced = true
  const { getByTestId } = renderGlass({ glassStyle: 'clear', tint: 'ink/80' }, 'dark')
  const glass = getByTestId('glass')
  expect(declared(glass, 'backdrop-filter')).toEqual([])
  expect(declared(glass, 'background-color')).toEqual(['var(--background)'])
  expect(themeColor(glass, '--background')).toBe('#392e50')
})

test('a light theme uses its custom solid surface when blur is unavailable', () => {
  env.blur = false
  const { getByTestId } = renderGlass(
    { glassStyle: 'clear', tint: 'color/50', surface: 'ink' },
    'light'
  )
  const glass = getByTestId('glass')
  expect(declared(glass, 'backdrop-filter')).toEqual([])
  expect(declared(glass, 'background-color')).toEqual(['var(--ink)'])
  expect(themeColor(glass, '--ink')).toBe('#141315')
})

test('GlassButton exposes the fallback title, click and disabled state on web', async () => {
  const { GlassButton } = await import('thestralui/glass/action')
  const action = vi.fn()
  const scene = (disabled?: boolean) => (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <GlassButton
        title="Save"
        systemImage="bookmark"
        disabled={disabled}
        onPress={action}
      />
    </ThestralUIProvider>
  )
  const { getByRole, rerender } = render(scene())
  const button = getByRole('button', { name: 'Save' })
  expect(declared(button, 'backdrop-filter').join()).toContain('saturate(')
  expect(declared(button, 'background-color').join()).toContain('var(--background) 86%')
  expect(button.tagName).toBe('BUTTON')
  expect(button).toHaveAttribute('type', 'button')
  fireEvent.click(button)
  expect(action).toHaveBeenCalledOnce()
  rerender(scene(true))
  fireEvent.click(button)
  expect(action).toHaveBeenCalledOnce()
})

test('a prominent web action paints the solid fallback surface even when backdrop blur is available', () => {
  const activate = vi.fn()
  const view = render(
    <ThestralUIProvider config={conf} defaultTheme="dark">
      <GlassButton title="Pay" prominent tint="ink/60" surface="ink" onPress={activate} />
    </ThestralUIProvider>
  )
  const button = view.getByRole('button', { name: 'Pay' })
  expect(button.tagName).toBe('BUTTON')
  expect(declared(button, 'background-color')).toContain('var(--ink)')
  expect(declared(button, 'backdrop-filter')).toEqual([])
  fireEvent.click(button)
  expect(activate).toHaveBeenCalledOnce()
})

test('an unstyled prominent action uses the theme primary fill and its paired foreground', () => {
  const view = render(
    <ThestralUIProvider config={conf} defaultTheme="light">
      <GlassButton title="Continue" prominent />
    </ThestralUIProvider>
  )
  const button = view.getByRole('button', { name: 'Continue' })
  expect(declared(button, 'background-color')).toContain('var(--accent-background)')
  expect(declared(view.getByText('Continue'), 'color')).toContain('var(--accent-color)')
})

test('compact filled buttons draw only the authored outline around their optical surface', () => {
  const scene = (outline: boolean) => (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <GlassButton
        title="Sort"
        filled
        compactHeight={30}
        surface="ink"
        {...(outline && {
          borderWidth: 1,
          borderStyle: 'solid' as const,
          borderColor: 'ink' as const,
        })}
      />
    </ThestralUIProvider>
  )
  const view = render(scene(false))
  const button = view.getByRole('button', { name: 'Sort' })
  const layer = button.firstElementChild!
  expect(layer).toHaveAttribute('aria-hidden', 'true')
  const fill = layer.firstElementChild!
  expect(declared(button, 'border-top-width')).toContain('0px')
  expect(declared(button, 'min-height')).toContain('44px')
  expect(declared(fill, 'height')).toContain('30px')
  expect(declared(fill, 'border-top-width')).toContain('0px')
  view.rerender(scene(true))
  expect(declared(button, 'border-top-width')).toContain('0px')
  expect(declared(fill, 'border-top-width')).toContain('1px')
})

test('server glass starts opaque until the transparency preference is known', () => {
  const html = renderToString(
    <ThestralUIProvider config={conf} disableInjectCSS>
      <Glass disableClassName data-testid="surface" />
    </ThestralUIProvider>
  )
  expect(html).toContain('data-testid="surface"')
  expect(html).not.toMatch(/backdrop-filter|blur\(/)
  const container = document.createElement('div')
  container.innerHTML = html
  const classes = container.querySelector('[data-testid=surface]')!.className
  env.reduced = true
  const solid = renderGlass()
  expect(
    solid
      .getByTestId('glass')
      .className.split(' ')
      .filter((key) => key.startsWith('_b-'))
      .every((key) => classes.includes(key))
  ).toBe(true)
  expect(declared(solid.getByTestId('glass'), 'background-color')).toContain(
    'var(--background)'
  )
})

test('glass action variants stay off the DOM and leave space around titles', () => {
  const tree = render(
    <ThestralUIProvider config={conf} defaultTheme="light">
      <GlassButton title="Save changes" buttonVariant="glass" leadingSystemImage="plus" />
      <GlassButton title="Submit" buttonVariant="filled" filled paddingInline={19} />
    </ThestralUIProvider>
  )
  const save = tree.getByRole('button', { name: 'Save changes' })
  expect.soft(save).not.toHaveAttribute('buttonvariant')
  expect.soft(save).not.toHaveAttribute('leadingsystemimage')
  expect.soft(declared(save, 'padding-inline')).toContain('var(--t-space-3)')
  const submit = tree.getByRole('button', { name: 'Submit' })
  expect.soft(submit).not.toHaveAttribute('buttonvariant')
  expect(declared(submit, 'padding-inline')).toContain('19px')
})

test('the solid page indicator uses opposite theme tokens for the track and dots', () => {
  env.reduced = true
  const view = render(
    <ThestralUIProvider config={conf} defaultTheme="dark">
      <PageIndicator
        count={3}
        page={1}
        onPageChange={() => {}}
        accessibilityLabel="Photos"
      />
    </ThestralUIProvider>
  )
  const page = view.getByRole('slider', { name: 'Photos' })
  const dot = page.querySelector('[data-page-index="1"]')!
  expect
    .soft(declared(dot.firstElementChild!, 'background-color'))
    .toContain('var(--background)')
  expect(declared(dot.parentElement!, 'background-color')).toContain('var(--color)')
})
