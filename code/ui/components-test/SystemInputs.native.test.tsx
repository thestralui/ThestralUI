import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass, mockGlassPlatform } from './glassNativeFixture'
import { createRef, useImperativeHandle, useState } from 'react'
import { inputRange } from '../glass/src/inputControlModel'

const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const inputHost = android ? 'MaterialInputView' : 'SystemInputView'

test('slider steps remain valid across overflowing spans and subnormal magnitudes', () => {
  expect(inputRange(7e307, -1.5e308, 1.5e308, 5e307).value / 5e307).toBeCloseTo(1, 12)
  expect(inputRange(1.5e308, -1.5e308, 1.5e308, 5e307).value).toBe(1.5e308)
  expect(inputRange(1e-120, 0, 4e-120, 1e-120).value).toBe(1e-120)
})

test('late native inputs cannot select removed options or edit a fixed range', async () => {
  const change = vi.fn()
  const owner = createRef<{ replace(values: string[]): void }>()
  const scene = await loadGlass(
    { NativeInput: 'SystemInputView' },
    'dark',
    undefined,
    async () => {
      const { SystemPicker, SystemStepper } = await import('@thestralui/glass/native')
      function Inputs() {
        const [values, setValues] = useState(['one', 'two'])
        useImperativeHandle(owner, () => ({ replace: setValues }), [])
        return (
          <>
            <SystemPicker
              label="Category"
              value={values[0] ?? ''}
              options={values.map((value) => ({ value, label: value }))}
              onValueChange={change}
            />
            <SystemStepper
              label="Guests"
              value={1}
              min={1}
              max={values.length || 1}
              onValueChange={change}
            />
          </>
        )
      }
      return <Inputs />
    }
  )
  const send = (input: number, value: string | number) =>
    scene.find(inputHost)[input].props.onInputChange({
      nativeEvent: { value: android ? String(value) : value },
    })
  try {
    await act(async () => owner.current!.replace(['three']))
    await act(async () => {
      send(0, 'two')
      send(1, 2)
    })
    expect(change).not.toHaveBeenCalled()
    await act(async () => owner.current!.replace([]))
    await act(async () => send(0, 'three'))
    expect(change).not.toHaveBeenCalled()
    await act(async () => owner.current!.replace(['three', 'four']))
    await act(async () => {
      send(0, 'four')
      send(1, 2)
    })
    expect(change.mock.calls).toEqual([['four'], [2]])
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('the native input receives the authored weight when the typography provider applies Bold Text', async () => {
  const scene = await loadGlass(
    { NativeInput: 'SystemInputView' },
    'light',
    undefined,
    async () => {
      const { TypographyProvider } = await import('@thestralui/web/typography')
      const { SystemSegmentedControl } = await import('@thestralui/glass/native')
      const selector = (
        <SystemSegmentedControl
          typographyRole="label"
          label="Category"
          options={[{ value: 'food', label: 'الطعام' }]}
          value="food"
          onValueChange={() => {}}
        />
      )
      return (
        <>
          {selector}
          <TypographyProvider boldText>{selector}</TypographyProvider>
          <TypographyProvider boldText roles={{ label: { weight: '800' } }}>
            {selector}
          </TypographyProvider>
        </>
      )
    }
  )
  try {
    const weights = scene.find(inputHost).map(({ props }) => {
      const { weight, baseWeight } = props.configuration.typography
      return [weight, baseWeight]
    })
    expect(weights).toEqual([
      ['600', undefined],
      ['800', '600'],
      ['900', '800'],
    ])
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('Material controls track the nested colour scheme and restore the outer theme', async () => {
  mockGlassPlatform('android')
  const owner = createRef<{ setDark(value: boolean): void }>()
  const scene = await loadGlass(
    { NativeInput: 'SystemInputView', NativeWindowTint: 'SystemWindowTintView' },
    'light',
    undefined,
    async () => {
      const { Theme } = await import('@thestralui/core')
      const { SystemToggle, SystemWindowTint } = await import('@thestralui/glass/native')
      function Content() {
        const [dark, setDark] = useState(false)
        useImperativeHandle(owner, () => ({ setDark }), [])
        return (
          <>
            <Theme name={dark ? 'dark_brand' : 'light_brand'}>
              <SystemWindowTint />
              <SystemToggle label="Updates" value onValueChange={() => {}} />
            </Theme>
            <SystemToggle label="Offers" value={false} onValueChange={() => {}} />
          </>
        )
      }
      return <Content />
    }
  )
  try {
    for (const dark of [false, true, false]) {
      await act(async () => owner.current!.setDark(dark))
      const controls = scene.find('MaterialInputView')
      expect(controls.map(({ props }) => props.configuration.dark)).toEqual([dark, false])
      expect(scene.find('SystemInputView')).toHaveLength(0)
      expect(scene.find('SystemWindowTintView')).toHaveLength(0)
    }
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('only the explicit window tint follows authored accents and native inputs inherit UIKit colors', async () => {
  mockGlassPlatform('ios')
  const scene = await loadGlass(
    {
      NativeInput: 'SystemInputView',
      NativeWindowTint: 'SystemWindowTintView',
      NativePageControl: 'UIPageControl',
    },
    'light',
    undefined,
    async () => {
      const { Theme } = await import('@thestralui/core')
      const { Pressable } = await import('react-native')
      const { SystemToggle } = await import('@thestralui/glass/native')
      const { SystemWindowTint } = await import('@thestralui/glass/native')
      const { PageIndicator } = await import('@thestralui/glass/native')
      const toggle = <SystemToggle label="Updates" value onValueChange={() => {}} />
      function Content() {
        const [theme, setTheme] = useState<'light' | 'dark' | 'bare' | 'v6'>('bare')
        return (
          <Theme
            name={
              theme === 'bare'
                ? 'light'
                : theme === 'v6'
                  ? 'light_v6'
                  : theme === 'dark'
                    ? 'dark_brand'
                    : 'light_brand'
            }
          >
            {(['light', 'dark', 'bare', 'v6'] as const).map((name) => (
              <Pressable
                key={name}
                testID={`accent-${name}`}
                onPress={() => setTheme(name)}
              />
            ))}
            <SystemWindowTint />
            {toggle}
            {theme === 'dark' && <Theme name="local">{toggle}</Theme>}
            <PageIndicator
              count={3}
              page={0}
              onPageChange={() => {}}
              accessibilityLabel="Promotions"
            />
          </Theme>
        )
      }
      return <Content />
    }
  )
  const select = (theme: string) =>
    scene.tree.root.findByProps({ testID: `accent-${theme}` }).props.onPress()
  try {
    expect(scene.find('SystemWindowTintView')).toHaveLength(0)
    expect(scene.find('SystemInputView')[0].props.controlAccent).toBeUndefined()
    await act(async () => select('light'))
    expect(scene.find('SystemWindowTintView')[0].props.controlAccent).toBe(0xff5b3fff)
    expect(scene.find('SystemInputView')[0].props.controlAccent).toBeUndefined()
    await act(async () => select('dark'))
    expect(scene.find('SystemWindowTintView')[0].props.controlAccent).toBe(0xff6b51ff)
    expect(scene.find('SystemInputView').map((node) => node.props.controlAccent)).toEqual(
      [undefined, undefined]
    )
    expect(scene.find('UIPageControl')[0].props.controlAccent).toBeUndefined()
    await act(async () => select('v6'))
    expect(scene.find('SystemWindowTintView')[0].props.controlAccent).toBe(0xff123456)
    expect(scene.find('UIPageControl')[0].props.controlAccent).toBeUndefined()
    expect(scene.find('SystemInputView')[0].props.controlAccent).toBeUndefined()
    await act(async () => select('bare'))
    expect(scene.find('SystemWindowTintView')).toHaveLength(0)
    expect(scene.find('UIPageControl')[0].props.controlAccent).toBeUndefined()
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('UIKit input hosts carry controlled values, layout, appearance and native events', async () => {
  mockGlassPlatform('ios')
  const changed = vi.fn()
  const start = new Date(2026, 11, 8, 15, 30)
  const end = new Date(2026, 11, 9, 12)
  const options = [{ label: 'Evening', value: 'pm', testID: 'evening' }]
  const scene = await loadGlass(
    { NativeInput: 'SystemInputView' },
    'dark',
    undefined,
    async () => {
      const {
        SystemPicker,
        SystemDatePicker,
        SystemSegmentedControl,
        SystemSlider,
        SystemStepper,
        SystemToggle,
        SystemColorWell,
      } = await import('@thestralui/glass/native')
      const choices = { options, value: 'pm', onValueChange: changed, label: 'Period' }
      return (
        <>
          <SystemPicker {...choices} presentation="wheel" />
          <SystemPicker {...choices} presentation="menu" />
          <SystemPicker {...choices} presentation="inline" />
          <SystemSegmentedControl
            {...choices}
            direction="rtl"
            iosSelectionStyle="highContrast"
          />
          <SystemDatePicker
            label="Time"
            mode="datetime"
            presentation="inline"
            value={new Date(2026, 11, 10)}
            minimumDate={start}
            maximumDate={end}
            onValueChange={changed}
          />
          <SystemSlider
            label="Distance"
            value={3}
            step={2}
            min={-1}
            max={10}
            onValueChange={changed}
          />
          <SystemStepper label="Guests" value={1} onValueChange={changed} />
          <SystemToggle label="Reminders" value disabled onValueChange={changed} />
          <SystemColorWell label="Accent" value="#abcdef" onValueChange={changed} />
        </>
      )
    }
  )
  try {
    const hosts = scene.find('SystemInputView')
    expect(hosts.map((host) => host.props.configuration.kind)).toEqual([
      'wheel',
      'menu',
      'inline',
      'segments',
      'date',
      'slider',
      'stepper',
      'toggle',
      'color',
    ])
    expect(hosts.every((host) => host.children.length === 0)).toBe(true)
    for (const host of hosts.slice(0, 4)) {
      expect(host.props.configuration.typography).toBeUndefined()
    }
    expect(hosts[3].props.configuration).toMatchObject({
      options,
      direction: 'rtl',
      iosSelectionStyle: 'highContrast',
      value: 'pm',
    })
    for (const host of hosts) expect(host.props.configuration.scheme).toBeUndefined()
    expect(hosts[4].props.configuration).toMatchObject({
      mode: 'datetime',
      presentation: 'inline',
      value: end.getTime(),
      minimumDate: start.getTime(),
    })
    await act(async () => {
      hosts[4].props.onInputChange({ nativeEvent: { value: start.getTime() } })
      hosts[5].props.onInputChange({ nativeEvent: { value: 7.2 } })
      hosts[7].props.onInputChange({ nativeEvent: { value: false } })
      hosts[8].props.onInputChange({ nativeEvent: { value: '#ff0080' } })
    })
    expect(changed.mock.calls).toEqual([[start], [7], ['#ff0080']])
    expect(hosts[5].props.configuration).toMatchObject({ value: 3, revision: 1 })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('system slider measurements cannot acknowledge a drag before the owner commits', async () => {
  mockGlassPlatform('ios')
  const changed = vi.fn()
  const owner = createRef<{ commit(value: number): void }>()
  const scene = await loadGlass(
    { NativeInput: 'SystemInputView' },
    'light',
    undefined,
    async () => {
      const { SystemSlider } = await import('@thestralui/glass/native')
      function Volume() {
        const [value, commit] = useState(40)
        useImperativeHandle(owner, () => ({ commit }), [])
        return (
          <SystemSlider
            label="Volume"
            min={0}
            max={100}
            value={value}
            onValueChange={changed}
          />
        )
      }
      return <Volume />
    }
  )
  try {
    const host = scene.find('SystemInputView')[0]
    const { sliderID } = host.props.configuration
    expect(sliderID).toBeTruthy()
    await act(async () => {
      host.props.onInputChange({
        nativeEvent: { sliderID, value: 100, sliderEventCount: 1 },
      })
      host.props.onInputSize({ nativeEvent: { width: 160, height: 48 } })
    })
    expect(changed).toHaveBeenCalledExactlyOnceWith(100)
    expect(host.props.configuration).toMatchObject({ value: 40, sliderEventCount: 0 })
    await act(async () => owner.current!.commit(100))
    expect(host.props.configuration).toMatchObject({ value: 100, sliderEventCount: 1 })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('the UIKit slider stops at its last reachable step and disables a one-value range', async () => {
  mockGlassPlatform('ios')
  const change = vi.fn()
  const scene = await loadGlass(
    { NativeInput: 'SystemInputView' },
    'light',
    undefined,
    async () => {
      const { SystemSlider } = await import('@thestralui/glass/native')
      const guests = { label: 'Guests', value: 8, max: 10, onValueChange: change }
      return (
        <>
          <SystemSlider {...guests} step={4} />
          <SystemSlider {...guests} step={4} max={3} />
          <SystemSlider {...guests} min={-0.5} max={0.4} step={0.2} />
          <SystemSlider {...guests} />
        </>
      )
    }
  )
  try {
    const hosts = scene.find('SystemInputView')
    expect(
      hosts.map(({ props }) => {
        const { min, max, value, disabled } = props.configuration
        return [min, max, value, disabled]
      })
    ).toEqual([
      [0, 8, 8, false],
      [0, 0, 0, true],
      [-0.5, 0.3, 0.3, false],
      [0, 10, 8, false],
    ])
    await act(async () => {
      hosts[1].props.onInputChange({ nativeEvent: { value: 3 } })
    })
    expect(change).not.toHaveBeenCalled()
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test.each([true, false])(
  'a presented UIKit picker cannot edit another field with the same choices (testID=%s)',
  async (identified) => {
    mockGlassPlatform('ios')
    const changed = vi.fn()
    const owner = createRef<{ edit(person: string): void }>()
    const scene = await loadGlass(
      { NativeInput: 'SystemInputView' },
      'light',
      undefined,
      async () => {
        const { SystemPicker } = await import('@thestralui/glass/native')
        function Seats() {
          const [person, edit] = useState('Alice')
          useImperativeHandle(owner, () => ({ edit }), [])
          return (
            <SystemPicker
              label={identified ? 'Seat' : person}
              testID={identified ? person : undefined}
              options={[
                { label: 'Aisle', value: 'aisle' },
                { label: 'Window', value: 'window' },
              ]}
              value="aisle"
              onValueChange={(seat) => changed(person, seat)}
            />
          )
        }
        return <Seats />
      }
    )
    try {
      const host = () => scene.find('SystemInputView')[0].props
      const { configuration, onInputChange } = host()
      const previous = { value: 'window', stepContext: configuration.stepContext }
      await act(async () => owner.current!.edit('Bob'))
      await act(async () => {
        host().onInputChange({ nativeEvent: previous })
        onInputChange({ nativeEvent: previous })
      })
      expect(changed).not.toHaveBeenCalled()
      const { stepContext } = host().configuration
      expect(stepContext).toBeTruthy()
      expect(stepContext).not.toBe(previous.stepContext)
      await act(async () => {
        host().onInputChange({ nativeEvent: { value: 'window', stepContext } })
      })
      expect(changed).toHaveBeenCalledExactlyOnceWith('Bob', 'window')
      await act(async () => owner.current!.edit('Alice'))
      await act(async () => host().onInputChange({ nativeEvent: previous }))
      expect(changed).toHaveBeenCalledTimes(1)
    } finally {
      await act(async () => scene.tree.unmount())
    }
  }
)
