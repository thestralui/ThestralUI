import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { useLayoutEffect } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (nodes: React.ReactNode) => (
  <ThestralUIProvider config={config}>{nodes}</ThestralUIProvider>
)
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('an explicit form owner is respected both outside and inside another form', () => {
  const page = render(
    wrap(
      <>
        <form id="owner" />
        <form>
          <Switch name="toggle" value="yes" form="owner" defaultChecked />
        </form>
        <Checkbox name="terms" value="yes" form="owner" defaultChecked />
      </>
    )
  )
  const [owner, other] = page.container.querySelectorAll('form')
  expect(Object.fromEntries(new FormData(owner))).toEqual({ terms: 'yes', toggle: 'yes' })
  expect([...new FormData(other)]).toEqual([])
})

test('validation focus returns from each hidden proxy to its visible host', () => {
  const page = render(
    wrap(
      <form>
        <Switch required id="toggle" name="toggle" />
        <Checkbox required id="check" name="check" />
        <RadioGroup required name="radio">
          <RadioGroup.Item id="radio" value="x" />
        </RadioGroup>
      </form>
    )
  )
  const proxies = page.container.querySelectorAll('input')
  expect(proxies).toHaveLength(3)
  for (const input of proxies) {
    act(() => input.focus())
    expect(document.activeElement?.id).toBe(input.name)
  }
})

test('controlled changes are committed before parent layout without activating an ancestor', () => {
  const layout = vi.fn(),
    clicked = vi.fn()
  function Parent({ checked }: { checked: boolean }) {
    useLayoutEffect(() => {
      layout(new FormData(document.querySelector('form')!).get('toggle'))
    })
    return (
      <form onClick={clicked}>
        <Switch name="toggle" checked={checked} value="yes" />
        <Checkbox name="check" checked={checked} />
        <RadioGroup value={checked ? 'one' : 'two'}>
          <RadioGroup.Item value="one" />
          <RadioGroup.Item value="two" />
        </RadioGroup>
      </form>
    )
  }
  const page = render(wrap(<Parent checked={false} />))
  page.rerender(wrap(<Parent checked />))
  expect(layout).toHaveBeenLastCalledWith('yes')
  expect(clicked).not.toHaveBeenCalled()
})

test('a form reset restores choice defaults and leaves controlled values intact', async () => {
  const page = render(
    wrap(
      <form>
        <Switch name="toggle" />
        <Checkbox name="check" defaultChecked />
        <Checkbox name="fixed" checked />
        <RadioGroup name="radio" defaultValue="one">
          <RadioGroup.Item value="one" />
          <RadioGroup.Item value="two" />
        </RadioGroup>
      </form>
    )
  )
  const form = page.container.querySelector('form')!
  const initial = Object.fromEntries(new FormData(form))
  fireEvent.click(page.getByRole('switch'))
  fireEvent.click(page.getAllByRole('checkbox')[0])
  fireEvent.click(page.getAllByRole('radio')[1])
  expect(Object.fromEntries(new FormData(form))).not.toEqual(initial)
  await act(async () => form.reset())
  expect(Object.fromEntries(new FormData(form))).toEqual(initial)
  expect(
    [...form.querySelectorAll('button')].map((n) => n.getAttribute('aria-checked'))
  ).toEqual(['false', 'true', 'true', 'true', 'false'])
})

test('a checkbox edit reaches React and native listeners once without a second activation', () => {
  const change = vi.fn(),
    click = vi.fn(),
    events: string[] = []
  const view = render(
    wrap(
      <form onClick={click} onChange={change}>
        <Checkbox name="terms" />
      </form>
    )
  )
  const form = view.container.querySelector('form')!
  for (const type of ['input', 'change'])
    form.addEventListener(type, (e) => events.push(e.type))
  fireEvent.click(view.getByRole('checkbox'))
  expect(change).toHaveBeenCalledOnce()
  expect(events).toEqual(['input', 'change'])
  expect(click).toHaveBeenCalledOnce()
})

test('one stopped press cannot suppress the next programmatic switch edit', () => {
  const scene = (checked: boolean) =>
    wrap(
      <form>
        <Switch name="toggle" checked={checked} onPress={(e) => e.stopPropagation()} />
      </form>
    )
  const view = render(scene(false))
  const events: string[] = []
  const form = view.container.querySelector('form')!
  for (const type of ['input', 'change'])
    form.addEventListener(type, (e) => events.push(e.type))
  fireEvent.click(view.getByRole('switch'))
  expect(events).toEqual([])
  view.rerender(scene(true))
  expect(events).toEqual(['input', 'change'])
})

test('a disabled range is excluded and an edited thumb notifies its form', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  const scene = (disabled: boolean, value: number[]) =>
    wrap(
      <form>
        <Slider disabled={disabled} value={value} name="range">
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider>
      </form>
    )
  const view = render(scene(true, [15, 55]))
  const form = view.container.querySelector('form')!
  const change = vi.fn()
  form.addEventListener('change', change)
  expect([...new FormData(form)]).toEqual([])
  view.rerender(scene(false, [20, 55]))
  expect(change).toHaveBeenCalledOnce()
})

test('a web select restores its original selection on reset', async () => {
  const page = render(
    wrap(
      <form>
        <Select native="web" name="fruit" defaultValue="pear">
          <Select.Group>
            <Select.Item value="lime">
              <Select.ItemText>Lime</Select.ItemText>
            </Select.Item>
            <Select.Item value="pear">
              <Select.ItemText>Pear</Select.ItemText>
            </Select.Item>
          </Select.Group>
        </Select>
      </form>
    )
  )
  const form = page.container.querySelector('form')!
  const select = form.querySelector('select')!
  fireEvent.change(select, { target: { value: 'lime' } })
  expect(select.value).toBe('lime')
  await act(async () => form.reset())
  expect(select.value).toBe('pear')
})

test('stopped choice presses cannot leak proxy clicks into an enclosing action', () => {
  const clicked = vi.fn()
  const view = render(
    wrap(
      <form onClick={clicked}>
        <Switch name="toggle" onPress={(event) => event.stopPropagation()} />
        <Checkbox name="check" onPress={(event) => event.stopPropagation()} />
        <RadioGroup name="radio">
          <RadioGroup.Item value="first" onPress={(event) => event.stopPropagation()} />
        </RadioGroup>
        <Switch name="veto" onPress={(event) => event.preventDefault()} />
      </form>
    )
  )
  const [toggle, veto] = view.getAllByRole('switch')
  for (const target of [toggle, view.getByRole('checkbox'), view.getByRole('radio')]) {
    fireEvent.click(target)
    expect(target.getAttribute('aria-checked')).toBe('true')
  }
  fireEvent.click(veto)
  expect(veto.getAttribute('aria-checked')).toBe('false')
  expect(clicked).not.toHaveBeenCalled()
})
