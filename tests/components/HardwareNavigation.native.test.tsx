import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { RovingFocusGroup } from 'thestralui/unstyled'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { act, cleanup, render } from '@testing-library/react-native'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  findNodeHandle: (view: { tag?: number }) => view.tag ?? null,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const bridge = getNativeCapabilities().modules.ThestralBehaviours
const targets = new Map<number, number>()
const listeners = new Set<(event: object) => void>()
const focus = vi.fn()
const register = vi.fn(async (tag: number, binding: number) => {
  targets.set(tag, binding)
})
beforeEach(() => {
  Object.assign(bridge, {
    registerKeyboardTarget: register,
    releaseKeyboardTarget: vi.fn(async (binding: number) => {
      for (const [tag, id] of targets) if (binding === id) targets.delete(tag)
    }),
    focusKeyboardTarget: focus,
    addListener: (name: string, handler: (event: object) => void) => {
      if (name === 'onKeyboardTarget') listeners.add(handler)
      return { remove: () => listeners.delete(handler) }
    },
  })
})
afterEach(() => {
  cleanup()
  targets.clear()
  listeners.clear()
  vi.clearAllMocks()
  for (const key of [
    'registerKeyboardTarget',
    'releaseKeyboardTarget',
    'focusKeyboardTarget',
    'addListener',
  ])
    delete bridge[key]
})

function mount(children: React.ReactNode) {
  const nodeMocks = new Map<number, object>()
  const scene = <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
  return render(scene, {
    createNodeMock: (el) => {
      const tag = Number((el.props as { testID?: string }).testID)
      if (!Number.isFinite(tag)) return null
      if (!nodeMocks.has(tag)) nodeMocks.set(tag, { tag })
      return nodeMocks.get(tag)
    },
  })
}
function press(focusedTag: number, key: string, details: object = {}) {
  const event = { focusedTag, key, binding: targets.get(focusedTag), ...details }
  act(() => listeners.forEach((listener) => listener(event)))
}

test('drawn tab callbacks receive modifiers from the focused target and can cancel movement', () => {
  const keydown = vi.fn((event) => event.preventDefault())
  mount(
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a" testID="11" onKeyDown={keydown} />
        <Tabs.Tab value="b" testID="12" />
      </Tabs.List>
    </Tabs>
  )
  press(11, 'k', { ctrlKey: true, shiftKey: true })
  expect(keydown).toHaveBeenCalledWith(
    expect.objectContaining({ key: 'k', ctrlKey: true, shiftKey: true, type: 'keydown' })
  )
  press(11, 'ArrowRight')
  expect(keydown).toHaveBeenCalledTimes(2)
  expect(focus).not.toHaveBeenCalled()
})

test('roving keys stay within the focused group and respect exclusions, axis, direction and loop', () => {
  const changed = vi.fn()
  const page = mount(
    <>
      <RovingFocusGroup
        orientation="horizontal"
        dir="rtl"
        loop
        onCurrentTabStopIdChange={changed}
      >
        <RovingFocusGroup.Item testID="1" tabStopId="one" />
        <RovingFocusGroup.Item testID="2" tabIndex={-1} />
        <RovingFocusGroup.Item asChild tabStopId="three">
          <View testID="3" />
        </RovingFocusGroup.Item>
      </RovingFocusGroup>
      <RovingFocusGroup orientation="vertical">
        <RovingFocusGroup.Item testID="4" />
        <RovingFocusGroup.Item testID="5" />
      </RovingFocusGroup>
    </>
  )
  expect(targets.has(1)).toBe(true)
  expect(targets.has(2)).toBe(false)
  expect(targets.has(3)).toBe(true)
  press(1, 'ArrowDown')
  press(1, 'ArrowLeft', { ctrlKey: true })
  press(4, 'ArrowUp')
  press(3, 'ArrowRight', { binding: targets.get(1) })
  expect(focus).not.toHaveBeenCalled()
  press(1, 'ArrowRight')
  expect(focus).toHaveBeenCalledExactlyOnceWith(targets.get(3))
  expect(changed).toHaveBeenCalledWith(
    'three',
    expect.objectContaining({ reason: 'keyboard' })
  )
  press(4, 'ArrowDown')
  expect(focus).toHaveBeenLastCalledWith(targets.get(5))
  page.unmount()
  expect(targets.size).toBe(0)
  expect(listeners.size).toBe(0)
})

if (process.env.TEST_NATIVE_PLATFORM === 'android') {
  test.each([
    ['horizontal', 'ltr', 'ArrowRight'],
    ['horizontal', 'rtl', 'ArrowLeft'],
    ['vertical', 'rtl', 'ArrowUp'],
  ] as const)('focused %s %s thumb steps on %s and repeat', (orientation, dir, key) => {
    const change = vi.fn()
    mount(
      <Slider
        orientation={orientation}
        dir={dir}
        defaultValue={[5, 10]}
        step={0.5}
        onValueChange={change}
      >
        <Slider.Thumb index={0} testID="7" />
        <Slider.Thumb index={1} testID="8" disabled />
      </Slider>
    )
    expect(targets.has(7)).toBe(true)
    expect(targets.has(8)).toBe(false)
    press(7, orientation === 'horizontal' ? 'ArrowUp' : 'ArrowRight')
    press(7, key, { metaKey: true })
    expect(change).not.toHaveBeenCalled()
    press(7, key)
    press(7, key, { repeat: true })
    expect(change.mock.calls.map(([values]) => values)).toEqual([
      [5.5, 10],
      [6, 10],
    ])
  })
}

test('the focused accordion trigger sends Home, End and arrows through its native binding', async () => {
  const { Accordion } =
    await import('@thestralui/ui/components/data-display/accordion/index')
  const change = vi.fn()
  mount(
    <Accordion type="single" onKeyDown={change}>
      {['21', '22', '23'].map((value) => (
        <Accordion.Item key={value} value={value} disabled={value === '22'}>
          <Accordion.Trigger testID={value}>{value}</Accordion.Trigger>
        </Accordion.Item>
      ))}
    </Accordion>
  )
  expect(targets.has(21)).toBe(true)
  expect(targets.has(22)).toBe(false)
  expect(targets.has(23)).toBe(true)
  press(21, 'ArrowDown')
  press(23, 'Home')
  press(21, 'End')
  press(23, 'ArrowDown')
  expect(focus.mock.calls.map(([binding]) => binding)).toEqual([
    targets.get(23),
    targets.get(21),
    targets.get(23),
    targets.get(21),
  ])
  expect(change).toHaveBeenCalledTimes(4)
})
