import '@testing-library/jest-dom'
import { render, fireEvent } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  SystemColorWell,
  SystemDatePicker,
  SystemPicker,
  SystemSegmentedControl,
  SystemSlider,
  SystemStepper,
  SystemToggle,
} from 'thestralui/glass/native'
import { expect, test, vi } from 'vitest'
import { inputRange } from '../../packages/core/src/controls/range'

const config = createThestralUI(getDefaultThestralUIConfig())
const options = [
  { label: 'First', value: 'a' },
  { label: 'Second', value: 'b' },
]

test('selection, numeric and boolean controls expose browser semantics and controlled updates', () => {
  const change = vi.fn()
  const tree = (disabled = false) => (
    <ThestralUIProvider config={config}>
      <SystemPicker label="Menu" options={options} value="b" onValueChange={change} />
      <SystemPicker
        label="List"
        presentation="wheel"
        options={options}
        value="a"
        onValueChange={change}
      />
      <SystemSegmentedControl
        label="Theme"
        options={options}
        disabled={disabled}
        value="a"
        onValueChange={change}
      />
      <SystemSlider
        label="Distance"
        value={2.5}
        min={2}
        max={8}
        step={0.5}
        onValueChange={change}
      />
      <SystemStepper
        label="Amount"
        value={0.3}
        min={0.1}
        max={0.35}
        step={0.1}
        onValueChange={change}
      />
      <SystemToggle
        label="Options"
        value={false}
        disabled={disabled}
        onValueChange={change}
      />
      <SystemColorWell label="Color" value="#ab32cd" onValueChange={change} />
    </ThestralUIProvider>
  )
  const scene = render(tree())
  expect(scene.getByRole('combobox')).toHaveValue('b')
  fireEvent.change(scene.getByRole('listbox'), { target: { value: 'b' } })
  expect(change).toHaveBeenLastCalledWith('b')
  expect(scene.getByRole('radio', { name: 'First' })).toBeChecked()
  fireEvent.click(scene.getByRole('radio', { name: 'Second' }))
  expect(change).toHaveBeenLastCalledWith('b')
  fireEvent.change(scene.getByRole('slider'), { target: { value: '4.5' } })
  expect(change).toHaveBeenLastCalledWith(4.5)
  expect(scene.getByRole('button', { name: 'Amount +' })).toBeDisabled()
  fireEvent.click(scene.getByRole('button', { name: 'Amount −' }))
  expect(change).toHaveBeenLastCalledWith(0.2)
  fireEvent.click(scene.getByRole('switch'))
  expect(change).toHaveBeenLastCalledWith(true)
  fireEvent.input(scene.getByLabelText('Color'), { target: { value: '#ff00cc' } })
  expect(change).toHaveBeenLastCalledWith('#ff00cc')
  scene.rerender(tree(true))
  expect(scene.getByRole('switch')).toBeDisabled()
  expect(scene.getByRole('radio', { name: 'First' })).toBeDisabled()
})

test('compact dates preserve local fields and inline month navigation respects the allowed days', () => {
  const value = new Date(2024, 1, 29, 10, 45),
    minimumDate = new Date(2024, 1, 28),
    maximumDate = new Date(2024, 2, 1, 18)
  const change = vi.fn()
  const scene = render(
    <ThestralUIProvider config={config}>
      <SystemDatePicker
        label="Booking"
        value={value}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onValueChange={change}
      />
      <SystemDatePicker
        label="Start"
        mode="datetime"
        presentation="inline"
        value={value}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onValueChange={change}
      />
    </ThestralUIProvider>
  )
  const date = scene.getByLabelText('Booking')
  expect(date).toHaveValue('2024-02-29')
  fireEvent.change(date, { target: { value: '2024-03-01' } })
  expect(change).toHaveBeenLastCalledWith(new Date(2024, 2, 1, 10, 45))
  expect(scene.getByRole('button', { name: 'January 2024' })).toBeDisabled()
  fireEvent.click(scene.getByRole('button', { name: 'March 2024' }))
  expect(scene.getByRole('button', { name: 'Saturday, March 2, 2024' })).toBeDisabled()
  fireEvent.click(scene.getByRole('button', { name: 'Friday, March 1, 2024' }))
  expect(change).toHaveBeenLastCalledWith(new Date(2024, 2, 1, 10, 45))
  fireEvent.change(scene.getByLabelText('Start', { selector: 'input' }), {
    target: { value: '17:30' },
  })
  expect(change).toHaveBeenLastCalledWith(new Date(2024, 1, 29, 17, 30))
})

test('numeric values clamp, snap to fractional intervals and tolerate degenerate ranges', () => {
  expect(inputRange(2 ** 50 + 1, 0, 2 ** 52, 1).value).toBe(2 ** 50 + 1)
  expect(inputRange(1.75, 0, 2, 0.5).value).toBe(2)
  expect(inputRange(0.3, 0.1, 0.35, 0.1).value).toBe(0.3)
  expect(inputRange(NaN, 8, 2, 0)).toEqual({ min: 8, max: 8, value: 8, step: undefined })
})

test('web inputs inherit the shared family and the wide role in rem', async () => {
  const { TypographyProvider } = await import('thestralui/styling')
  const scene = render(
    <ThestralUIProvider config={config}>
      <TypographyProvider platform="web" wide bodyFamily="Georgia">
        <SystemPicker
          label="Family choice"
          value="a"
          options={options}
          onValueChange={() => {}}
          typographyRole="caption"
        />
      </TypographyProvider>
    </ThestralUIProvider>
  )
  const frame = scene.getByLabelText('Family choice').closest('.t-input-control')
  expect(frame).toHaveStyle({
    fontFamily: 'Georgia',
    fontSize: '0.8125rem',
    fontWeight: '400',
  })
})

test('a switch keeps a full touch target as the app enlarges label text', async () => {
  const { TypographyProvider } = await import('thestralui/styling')
  const scene = render(
    <ThestralUIProvider config={config}>
      <TypographyProvider platform="web" scale={3}>
        <SystemToggle label="Alerts" value onValueChange={() => {}} />
      </TypographyProvider>
    </ThestralUIProvider>
  )
  const control = scene.getByRole('switch', { name: 'Alerts' })
  expect(getComputedStyle(control).width).toBe('3rem')
  expect(getComputedStyle(control).height).toBe('1.6875rem')
  expect(getComputedStyle(control.closest('label')!).minHeight).toBe('2.75rem')
})

test('a closed picker leaves room for enlarged labels and keeps the native RTL selection', async () => {
  const { TypographyProvider } = await import('thestralui/styling')
  const scene = render(
    <ThestralUIProvider config={config}>
      <TypographyProvider platform="web" scale={3}>
        <SystemPicker
          label="Sort"
          direction="rtl"
          value="a"
          options={options}
          onValueChange={() => {}}
        />
      </TypographyProvider>
    </ThestralUIProvider>
  )
  const select = scene.getByRole('combobox', { name: 'Sort' })
  const style = getComputedStyle(select)
  expect(select.tagName).toBe('SELECT')
  expect(select.closest('[dir]')).toHaveAttribute('dir', 'rtl')
  expect(style.paddingInline).toMatch(/min\(0?\.7em,\s*0?\.5rem\)/)
  expect(style.minHeight).toMatch(/max\(2\.75rem,\s*2\.5em\)/)
  expect(style.textOverflow).toBe('ellipsis')
})

test('an inline web picker presents a labeled radio group with native keyboard and disabled semantics', () => {
  const change = vi.fn()
  function picker(disabled: boolean) {
    return (
      <ThestralUIProvider config={config}>
        <SystemPicker
          label="Sort the list"
          presentation="inline"
          testID="sorting"
          options={options}
          value="a"
          onValueChange={change}
          disabled={disabled}
        />
      </ThestralUIProvider>
    )
  }
  const scene = render(picker(false))
  const group = scene.getByRole('radiogroup', { name: 'Sort the list' })
  const radios = group.querySelectorAll('input[type=radio]')
  expect(radios).toHaveLength(2)
  expect(radios[0]).toBeChecked()
  expect(radios[0].getAttribute('name')).toBe(radios[1].getAttribute('name'))
  fireEvent.click(radios[1])
  expect(change).toHaveBeenCalledExactlyOnceWith('b')
  scene.rerender(picker(true))
  expect(radios[1]).toBeDisabled()
})

test('the selected calendar day uses the app accent and retains system colours in forced-colour mode', () => {
  const scene = render(
    <ThestralUIProvider config={config}>
      <SystemDatePicker
        label="Visit date"
        value={new Date(2024, 1, 29)}
        presentation="inline"
        onValueChange={() => {}}
      />
    </ThestralUIProvider>
  )
  const selected = scene.getByRole('button', { pressed: true })
  const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])
  const matching = (rule: CSSRule): rule is CSSStyleRule =>
    'selectorText' in rule &&
    String(rule.selectorText).includes('aria-pressed') &&
    selected.matches(String(rule.selectorText))
  const normal = rules.find(matching)
  expect(normal?.style.getPropertyValue('background-color')).toContain('var(--accent,')
  expect(normal?.style.getPropertyValue('color')).toContain('var(--onAccent,')
  expect(normal?.style.getPropertyValue('background-color')).toContain(
    'var(--accent-background,'
  )
  expect(normal?.style.getPropertyValue('color')).toContain('var(--accent-color,')
  const forced = rules.find(
    (r): r is CSSMediaRule =>
      'media' in r &&
      r.cssText.includes('forced-colors') &&
      r.cssText.includes('aria-pressed')
  )
  const active = [...(forced?.cssRules ?? [])].find(matching)
  expect(active?.style.getPropertyValue('background-color').toLowerCase()).toBe(
    'highlight'
  )
})

test('the full-width segment bar retains the labelled native radio choices', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <SystemSegmentedControl
        fullWidth
        label="Photos"
        options={options}
        value="b"
        onValueChange={() => {}}
      />
    </ThestralUIProvider>
  )
  expect(view.getByRole('radiogroup', { name: 'Photos' })).toHaveClass('full-width')
  expect(view.getByRole('radio', { name: 'Second' })).toBeChecked()
})

test('a checked browser switch uses theme colours and follows the system high-contrast palette', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <SystemToggle label="Enabled" value onValueChange={() => {}} />
    </ThestralUIProvider>
  )
  const control = view.getByRole('switch', { checked: true })
  const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])
  const track = (rule: CSSRule): rule is CSSStyleRule =>
    'selectorText' in rule && rule.selectorText === '.t-input-control .switch:checked'
  expect(rules.find(track)?.style.backgroundColor).toContain('var(--accent,')
  const forced = rules.find(
    (rule): rule is CSSMediaRule =>
      'media' in rule &&
      rule.cssText.includes('forced-colors') &&
      rule.cssText.includes('.switch:checked')
  )
  expect(
    [...(forced?.cssRules ?? [])].find(track)?.style.backgroundColor.toLowerCase()
  ).toBe('highlight')
  expect(control).toBeChecked()
})

test('the segment thumb starts at the previous label even when the group wraps or mirrors', () => {
  const change = vi.fn()
  const view = render(
    <ThestralUIProvider config={config}>
      <SystemSegmentedControl
        label="View"
        options={options}
        direction="rtl"
        value="a"
        onValueChange={change}
      />
    </ThestralUIProvider>
  )
  const first = view.getByLabelText('First').parentElement!
  const second = view.getByLabelText('Second').parentElement!
  vi.spyOn(first, 'getBoundingClientRect').mockReturnValue(new DOMRect(45, 12, 66, 32))
  vi.spyOn(second, 'getBoundingClientRect').mockReturnValue(new DOMRect(22, 48, 44, 32))
  fireEvent.click(view.getByLabelText('Second'))
  expect(change).toHaveBeenCalledWith('b')
  expect(second.style.getPropertyValue('--segment-x')).toBe('23px')
  expect(second.style.getPropertyValue('--segment-y')).toBe('-36px')
  expect(second.style.getPropertyValue('--segment-width')).toBe('1.5')
})

test('inline calendars preserve localized weekday and day widths when text is enlarged', () => {
  const previousLanguage = document.documentElement.lang
  document.documentElement.lang = 'ar'
  const scene = render(
    <ThestralUIProvider config={config}>
      <SystemDatePicker
        label="Visit"
        value={new Date(2026, 11, 10)}
        presentation="inline"
        direction="rtl"
        onValueChange={() => {}}
      />
    </ThestralUIProvider>
  )
  try {
    const grid = scene
      .getByRole('group', { name: 'Visit' })
      .querySelector<HTMLElement>('.days')!
    const weekdays = [...grid.querySelectorAll(':scope > span')]
    expect(weekdays).toHaveLength(7)
    for (const weekday of weekdays) {
      expect(weekday.querySelector('.weekday-short')).not.toBeNull()
      expect(weekday.querySelector('.weekday-narrow')?.textContent).toHaveLength(1)
    }
    const layout = getComputedStyle(grid)
    expect(layout.gridTemplateColumns).toContain('max-content')
    expect(layout.overflowX).toBe('auto')
    const day = grid.querySelector<HTMLButtonElement>('[data-day="2026-12-10"]')!
    expect(day).toHaveAccessibleName(
      new Date(2026, 11, 10).toLocaleDateString('ar', { dateStyle: 'full' })
    )
  } finally {
    scene.unmount()
    document.documentElement.lang = previousLanguage
  }
})

test('Glass system inputs expose browser semantics and controlled updates', () => {
  const change = vi.fn()
  const controls = (value: string, replacement: boolean) => (
    <ThestralUIProvider config={config}>
      <SystemPicker
        label="Route"
        presentation="inline"
        value={value}
        options={replacement ? [{ label: 'Express', value: 'c' }, options[1]] : options}
        onValueChange={change}
      />
      <SystemToggle label="Notifications" value={value === 'b'} onValueChange={change} />
    </ThestralUIProvider>
  )
  const page = render(controls('a', false))
  expect(page.getByRole('radio', { name: 'First' })).toBeChecked()
  expect(page.getByRole('switch', { name: 'Notifications' })).not.toBeChecked()
  page.rerender(controls('b', true))
  expect(page.queryByRole('radio', { name: 'First' })).toBeNull()
  expect(page.getByRole('radio', { name: 'Second' })).toBeChecked()
  expect(page.getByRole('switch', { name: 'Notifications' })).toBeChecked()
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(page.getByRole('radio', { name: 'Express' }))
  expect(change).toHaveBeenCalledExactlyOnceWith('c')
})
