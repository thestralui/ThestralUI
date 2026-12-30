import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { LinearGradient } from '@thestralui/ui/components/media/gradient/index'
import { render, cleanup } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
afterEach(cleanup)

test('a gradient keeps the outline of a focused child outside its rounded fill', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <LinearGradient data-testid="frame" borderRadius={12}>
        <button type="button" style={{ outline: '2px solid', outlineOffset: 2 }}>
          Choose
        </button>
      </LinearGradient>
    </ThestralUIProvider>
  )
  const action = page.getByRole('button')
  action.focus()
  expect(document.activeElement).toBe(action)
  const frame = page.getByTestId('frame')
  expect(getComputedStyle(frame).overflow).not.toBe('hidden')
  const fill = frame.firstElementChild as HTMLElement
  expect(fill.style.borderRadius).toBe('inherit')
  expect(fill.contains(action)).toBe(false)
})

test('omitting colors draws the documented black to white gradient', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <LinearGradient data-testid="default" />
      <LinearGradient data-testid="explicit" colors={['#000', '#fff']} />
    </ThestralUIProvider>
  )
  const background = (id: string) =>
    getComputedStyle(view.getByTestId(id).firstElementChild!).backgroundImage
  expect(background('explicit')).toContain('linear-gradient(')
  expect(background('default')).toBe(background('explicit'))
})

test('unknown gradient names use the fallback without rejecting valid CSS colors', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <LinearGradient data-testid="invalid" colors={['notacolor', '#123456']} />
      <LinearGradient data-testid="valid" colors={['tomato', 'currentColor']} />
      <LinearGradient data-testid="fallback" />
    </ThestralUIProvider>
  )
  const background = (id: string) =>
    getComputedStyle(view.getByTestId(id).firstElementChild!).backgroundImage
  expect(background('invalid')).toEqual(background('fallback'))
  expect(background('valid')).not.toEqual(background('fallback'))
})

test.each([' notacolor ', 'not_a_color', '$missing', 'inherit', '#badhex', 'bogus(1)'])(
  'invalid gradient stop %s resets both colors and positions',
  (stop) => {
    const view = render(
      <ThestralUIProvider config={config}>
        <LinearGradient
          data-testid="invalid"
          colors={[stop, '#123456']}
          locations={[0.2, 0.8]}
        />
        <LinearGradient data-testid="fallback" />
      </ThestralUIProvider>
    )
    const background = (id: string) =>
      getComputedStyle(view.getByTestId(id).firstElementChild!).backgroundImage
    expect(background('invalid')).toBe(background('fallback'))
  }
)
