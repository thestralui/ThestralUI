import '@testing-library/jest-dom'
import { defaultConfig } from '@thestralui/config/v6'
import {
  createThestralUI,
  ThestralUIProvider,
  View,
  resolveSizing,
} from '@thestralui/core'
import { createCollection } from '@thestralui/collection'
import { Input } from '@thestralui/input'
import { createSwitch } from '@thestralui/switch'
import { useTab, useTabsList } from '@thestralui/tabs-headless'
import { Square, getShapeSize } from '@thestralui/shapes'
import { wrapChildrenInText } from '@thestralui/text'
import { Spinner } from '@thestralui/spinner'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { isValidElement, type ReactNode } from 'react'

const config = createThestralUI(defaultConfig)
const wrapper = ({ children }: { children: ReactNode }) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('ordinary frame and thumb functions render and toggle without a staticConfig', () => {
  const Frame = (props: React.ComponentProps<typeof View>) => <View {...props} />
  const Thumb = (props: React.ComponentProps<typeof View>) => (
    <View {...props} testID="target" />
  )
  const Toggle = createSwitch({ Frame, Thumb })
  const page = render(
    <Toggle>
      <Toggle.Thumb />
    </Toggle>,
    { wrapper }
  )
  expect(page.getByTestId('target')).toBeTruthy()
  const toggle = page.getByRole('switch')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-checked', 'true')
  expect(Frame).not.toHaveProperty('staticConfig')
})

test('rows switches Input to a textarea and keeps selection on its new host', () => {
  const onSelectionChange = vi.fn()
  const editor = { defaultValue: 'Hello', selection: { start: 2 }, onSelectionChange }
  const page = render(<Input rows={1} {...editor} />, { wrapper })
  expect(page.getByRole('textbox').tagName).toBe('INPUT')
  page.rerender(<Input rows={3} {...editor} />)
  const field = page.getByRole('textbox') as HTMLTextAreaElement
  expect(field.tagName).toBe('TEXTAREA')
  expect(field.rows).toBe(3)
  expect(field.selectionStart).toBe(2)
  fireEvent.select(field)
  expect(onSelectionChange).toHaveBeenCalledWith({
    nativeEvent: { selection: { start: 2, end: 2 } },
  })
})

test('Collection.Slot forwards names, styles and composed events', () => {
  const [Collection] = createCollection('Targets')
  const click = vi.fn()
  const child = vi.fn()
  const page = render(
    <Collection.Provider>
      <Collection.Slot onPress={click} aria-label="Target" style={{ opacity: 0.4 }}>
        <button type="button" onClick={child} />
      </Collection.Slot>
    </Collection.Provider>,
    { wrapper }
  )
  const button = page.getByRole('button', { name: 'Target' })
  expect(button.style.opacity).toBe('0.4')
  fireEvent.click(button)
  expect(click).toHaveBeenCalledOnce()
  expect(child).toHaveBeenCalledOnce()
})

test('headless tabs expose one tab stop and skip disabled peers on arrows, Home and End', () => {
  const choose = vi.fn()
  function Tab({ value }: { value: string }) {
    const {
      tabProps: { onPress, ...props },
    } = useTab({
      baseId: 'files',
      value,
      selectedValue: 'A',
      disabled: value === 'B',
      onChange: choose,
    })
    return (
      <button type="button" {...props} onClick={onPress}>
        {value}
      </button>
    )
  }
  function List() {
    return (
      <div {...useTabsList({}).listProps}>
        <Tab value="A" />
        <Tab value="B" />
        <Tab value="C" />
      </div>
    )
  }
  const page = render(<List />)
  const tabs = page.getAllByRole('tab')
  expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
  tabs[0].focus()
  fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
  expect(tabs[2]).toHaveFocus()
  expect(choose).toHaveBeenCalledWith('C')
  fireEvent.keyDown(tabs[2], { key: 'Home' })
  expect(tabs[0]).toHaveFocus()
  fireEvent.keyDown(tabs[0], { key: 'End' })
  expect(tabs[2]).toHaveFocus()
  fireEvent.keyDown(tabs[2], { key: 'ArrowLeft' })
  expect(tabs[0]).toHaveFocus()
})

test('caption wrapping forwards zeroes and all parent text styles with local overrides', () => {
  const [caption] = wrapChildrenInText('span', {
    children: 'Languages',
    letterSpacing: 0,
    lineHeight: 22,
    textTransform: 'uppercase',
    numberOfLines: 2,
    textDecorationLine: 'underline',
    textProps: { lineHeight: 24 },
  })
  expect(isValidElement(caption) && caption.props).toMatchObject({
    letterSpacing: 0,
    lineHeight: 24,
    textTransform: 'uppercase',
    numberOfLines: 2,
    textDecorationLine: 'underline',
  })
})

test('Spinner preserves its optional caption beside the indicator', () => {
  const page = render(
    <Spinner>
      <span>Fetching</span>
    </Spinner>,
    { wrapper }
  )
  expect(page.getByText('Fetching')).toBeVisible()
  expect(page.container.querySelector('svg')).toBeTruthy()
})

test('shape sizes preserve relative lengths and use the configured square for ladder names', () => {
  const env = {
    tokens: config.tokensParsed,
    fonts: config.fontsParsed,
    sizing: config.sizing,
    font: config.fontsParsed.body,
    theme: config.themes.light,
  } as unknown as Parameters<typeof getShapeSize>[1]
  for (const size of ['2rem', '35%', 'auto'] as const) {
    expect(getShapeSize(size, env)).toMatchObject({ width: size, height: size })
  }
  expect(getShapeSize('md', env)).toMatchObject({ width: resolveSizing('md').square })
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  render(<Square size="bogus-token" />, { wrapper })
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('bogus-token'))
})
