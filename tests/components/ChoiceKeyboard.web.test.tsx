import { cleanup, fireEvent, render, act, waitFor } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { flushSync } from 'react-dom'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: React.ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('keyboard activation respects onPress cancellation and nested key ownership', () => {
  const change = vi.fn()
  const page = render(
    wrap(
      <RadioGroup value="a" onValueChange={change}>
        <RadioGroup.Item value="a" />
        <RadioGroup.Item value="b" onPress={(e) => e.preventDefault()}>
          <input />
        </RadioGroup.Item>
      </RadioGroup>
    )
  )
  const radio = page.getAllByRole('radio')[1]
  for (const target of [radio, page.getByRole('textbox')]) {
    fireEvent.keyDown(target, { key: ' ' })
    fireEvent.keyDown(target, { key: 'Enter' })
  }
  fireEvent.click(radio)
  expect(change).not.toHaveBeenCalled()
})

test('an arrow in another widget cannot select a subsequently focused radio', () => {
  const change = vi.fn()
  const page = render(
    wrap(
      <>
        <input />
        <RadioGroup value="a" onValueChange={change}>
          <RadioGroup.Item value="a" />
          <RadioGroup.Item value="b" />
        </RadioGroup>
      </>
    )
  )
  const input = page.getByRole('textbox')
  const second = page.getAllByRole('radio')[1]
  act(() => input.focus())
  fireEvent.keyDown(input, { key: 'ArrowRight' })
  act(() => second.focus())
  fireEvent.keyUp(input, { key: 'ArrowRight' })
  expect(change).not.toHaveBeenCalled()
})

test('changing the selected radio moves the keyboard entry point to the new value', () => {
  const scene = (value: string) =>
    wrap(
      <RadioGroup value={value}>
        <RadioGroup.Item value="a" />
        <RadioGroup.Item value="b" />
      </RadioGroup>
    )
  const page = render(scene('a'))
  const [first, second] = page.getAllByRole('radio')
  act(() => first.focus())
  page.rerender(scene('b'))
  expect(first.tabIndex).toBe(-1)
  expect(second.tabIndex).toBe(0)
})

test('a newly disabled group has no empty tab stop in the frame it mounts', () => {
  const page = render(wrap(<input />))
  act(() => {
    flushSync(() =>
      page.rerender(
        wrap(
          <fieldset disabled>
            <RadioGroup>
              <RadioGroup.Item value="a" />
              <RadioGroup.Item value="b" />
            </RadioGroup>
          </fieldset>
        )
      )
    )
    const fieldset = page.container.querySelector('fieldset')!
    expect(
      fieldset.querySelectorAll('[role="radio"][aria-disabled="true"]')
    ).toHaveLength(2)
    expect(fieldset.querySelector('[tabindex="0"]')).toBeNull()
  })
})

test('a disabled HTML fieldset removes the focus stop and recovers on re-enable', async () => {
  const page = render(
    wrap(
      <fieldset disabled>
        <RadioGroup>
          <RadioGroup.Item value="a" />
          <RadioGroup.Item value="b" />
        </RadioGroup>
      </fieldset>
    )
  )
  const fieldset = page.container.querySelector('fieldset')!
  expect(fieldset.querySelector('[tabindex="0"]')).toBeNull()
  fieldset.disabled = false
  await waitFor(() => expect(fieldset.querySelector('[tabindex="0"]')).not.toBeNull())
})

test('native web radio items retain their caption, ref and handlers', () => {
  const press = vi.fn()
  const focus = vi.fn()
  const ref = vi.fn()
  const page = render(
    wrap(
      <RadioGroup native="web">
        <RadioGroup.Item
          value="x"
          testID="option"
          ref={ref}
          onPress={press}
          onFocus={focus}
        >
          Milk
        </RadioGroup.Item>
      </RadioGroup>
    )
  )
  const input = page.getByRole('radio', { name: 'Milk' })
  expect(page.getByTestId('option')).toBe(input)
  expect(ref).toHaveBeenCalledWith(input)
  fireEvent.focus(input)
  fireEvent.click(input)
  expect(press).toHaveBeenCalledOnce()
  expect(focus).toHaveBeenCalledOnce()
})

test.each([true, false])(
  'unnamed radios share one name per group (native web %s)',
  (native) => {
    const group = () => (
      <RadioGroup native={native ? 'web' : false} required>
        <RadioGroup.Item value="a" />
        <RadioGroup.Item value="b" />
      </RadioGroup>
    )
    const page = render(
      wrap(
        <form>
          {group()}
          {group()}
        </form>
      )
    )
    const inputs = Array.from(page.container.querySelectorAll('input'))
    expect(inputs.map((i) => i.name)).toHaveLength(4)
    expect(inputs[0].name).toBeTruthy()
    expect(inputs[0].name).toBe(inputs[1].name)
    expect(inputs[2].name).toBe(inputs[3].name)
    expect(inputs[0].name).not.toBe(inputs[2].name)
  }
)

test('activating a nested radio cannot select its enclosing radio', () => {
  const outer = vi.fn()
  const inner = vi.fn()
  const page = render(
    wrap(
      <RadioGroup value="one" onValueChange={outer}>
        <RadioGroup.Item value="one" />
        <RadioGroup.Item value="two" render="div">
          <RadioGroup value="a" onValueChange={inner}>
            <RadioGroup.Item value="a" />
            <RadioGroup.Item id="nested" value="b" />
          </RadioGroup>
        </RadioGroup.Item>
      </RadioGroup>
    )
  )
  const radio = page.container.querySelector('#nested')!
  fireEvent.keyDown(radio, { key: ' ' })
  expect(outer).not.toHaveBeenCalled()
  fireEvent.keyUp(radio, { key: ' ' })
  fireEvent.click(radio)
  expect(inner).toHaveBeenCalledExactlyOnceWith('b')
  expect(outer).not.toHaveBeenCalled()
})
