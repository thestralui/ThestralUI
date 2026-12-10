import { createElement, useLayoutEffect } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  SystemColorWell,
  SystemDatePicker,
  SystemPicker,
  SystemSegmentedControl,
  SystemSlider,
  SystemStepper,
  SystemToggle,
} from '../glass/src/InputControls.native'

const displayed = new Map<string, string>()
vi.mock('../glass/src/materialInputHost.native', () => ({
  MaterialInput: (props: { configuration: { kind: string; value: string } }) => {
    const encoded = JSON.stringify(props.configuration)
    useLayoutEffect(() => {
      // Fabric updates a native object prop only when its serialized contents change.
      const configuration = JSON.parse(encoded)
      displayed.set(configuration.kind, configuration.value)
    }, [encoded])
    return createElement('MaterialInput', props)
  },
}))
vi.mock('@thestralui/core', async (load) => ({
  ...(await load<typeof import('@thestralui/core')>()),
  useThemeScheme: () => 'dark',
}))

test('Material widgets receive controlled state, local direction, and labeled choices through the Android bridge', async () => {
  const change = vi.fn()
  const date = new Date(2026, 11, 10, 16, 30)
  const options = [{ value: 'one', label: 'First', testID: 'first-choice' }]
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemPicker
          label="Choice"
          value="none"
          presentation="wheel"
          direction="rtl"
          options={options}
          onValueChange={change}
        />
        <SystemSegmentedControl
          label="Segments"
          value="one"
          options={options}
          disabled
          onValueChange={change}
        />
        <SystemDatePicker
          label="Arrival"
          value={date}
          mode="datetime"
          minimumDate={date}
          onValueChange={change}
        />
        <SystemSlider
          label="Radius"
          min={5}
          max={16}
          step={3}
          value={9}
          onValueChange={change}
        />
        <SystemStepper label="Guests" max={3} value={2} onValueChange={change} />
        <SystemToggle label="Enabled" value onValueChange={change} />
        <SystemColorWell label="Color" value="#223344" onValueChange={change} />
      </>
    )
  })
  try {
    const hosts = tree.root.findAll((n) => String(n.type) === 'MaterialInput')
    const [picker, segments, calendar, slider, stepper, toggle, well] = hosts
    const emit = (host: ReactTestInstance, value: string) =>
      host.props.onInputChange({ nativeEvent: { value } })
    expect(hosts.map((n) => n.props.configuration.kind)).toEqual([
      'picker',
      'segments',
      'date',
      'slider',
      'stepper',
      'toggle',
      'color',
    ])
    expect(picker.props.configuration).toMatchObject({
      presentation: 'wheel',
      titleTypography: expect.objectContaining({ textStyle: 'title2' }),
      direction: 'rtl',
      options,
      dark: true,
    })
    expect(calendar.props.configuration).toMatchObject({
      value: String(date.getTime()),
      min: date.getTime(),
      mode: 'datetime',
    })
    expect(slider.props.configuration).toMatchObject({ value: '8', max: 16, step: 3 })
    expect(stepper.props.configuration.step).toBe(1)
    await act(async () => {
      emit(picker, 'one')
      emit(picker, 'invalid')
      emit(segments, 'ignored')
      emit(calendar, String(date.getTime() + 60000))
      emit(slider, '16')
      emit(stepper, '4')
      emit(toggle, 'false')
      emit(well, '#00aACC')
      emit(well, '#GG0000')
    })
    expect(change.mock.calls.map(([value]) => value)).toEqual([
      'one',
      new Date(date.getTime() + 60000),
      14,
      3,
      false,
      '#00aacc',
    ])
    await act(async () => picker.props.onInputSize({ nativeEvent: { height: 183.5 } }))
    expect(picker.props.style[0].height).toBe(184)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a rejected platform edit restores the controlled switch, segment and slider on the native host', async () => {
  const change = vi.fn()
  const options = [
    { value: 'one', label: 'One' },
    { value: 'two', label: 'Two' },
  ]
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemToggle label="Enabled" value={false} onValueChange={change} />
        <SystemSegmentedControl
          label="Choice"
          options={options}
          value="one"
          onValueChange={change}
        />
        <SystemSlider label="Radius" min={1} max={12} value={4} onValueChange={change} />
      </>
    )
  })
  try {
    const hosts = tree.root.findAll((n) => String(n.type) === 'MaterialInput')
    const edits = ['true', 'two', '8']
    for (const [i, host] of hosts.entries())
      await act(async () => {
        displayed.set(host.props.configuration.kind, edits[i])
        host.props.onInputChange({ nativeEvent: { value: edits[i] } })
      })
    expect(change.mock.calls).toEqual([[true], ['two'], [8]])
    expect(hosts.map((h) => displayed.get(h.props.configuration.kind))).toEqual([
      'false',
      'one',
      '4',
    ])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a stepper reserves both actions in a form row and a menu adopts its native text width', async () => {
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemStepper
          label="Amount"
          value={25}
          showValue={false}
          onValueChange={vi.fn()}
        />
        <SystemPicker
          label="Sort"
          value="recommended"
          options={[{ value: 'recommended', label: 'Recommended' }]}
          onValueChange={vi.fn()}
        />
      </>
    )
  })
  try {
    const [stepper, menu] = tree.root.findAll((n) => String(n.type) === 'MaterialInput')
    expect(stepper.props.style[0].width).toBe(96)
    await act(async () =>
      menu.props.onInputSize({ nativeEvent: { height: 47.9, width: 167.2 } })
    )
    expect(menu.props.style[0]).toMatchObject({
      width: 168,
      maxWidth: '100%',
      height: 48,
    })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Material text receives the custom family and the unscaled sp role', async () => {
  const { TypographyProvider } = await import('@thestralui/web/typography')
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <TypographyProvider platform="android" bodyFamily="Roboto" scale={1.25}>
        <SystemStepper
          label="Guests"
          value={2}
          onValueChange={() => {}}
          typographyRole="footnote"
        />
      </TypographyProvider>
    )
  })
  try {
    const widget = tree.root.find((node) => String(node.type) === 'MaterialInput')
    expect(widget.props.configuration.typography).toMatchObject({
      family: 'Roboto',
      size: 16.25,
      weight: '400',
      textStyle: 'footnote',
      materialRole: 'bodySmall',
    })
  } finally {
    await act(async () => tree.unmount())
  }
})
