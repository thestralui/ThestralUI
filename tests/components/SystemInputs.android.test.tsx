import './configure'
import { MessageProvider } from 'thestralui/styling'
import { createElement, useLayoutEffect, useState } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { SystemColorWell } from '@thestralui/ui/components/forms/color-well/system-color-well.native'
import { SystemDatePicker } from '@thestralui/ui/components/forms/date-picker/system-date-picker.native'
import { SystemPicker } from '@thestralui/ui/components/forms/select/system-picker.native'
import { SystemSegmentedControl } from '@thestralui/ui/components/forms/segmented-control/system-segmented-control.native'
import { SystemSlider } from '@thestralui/ui/components/forms/slider/system-slider.native'
import { SystemStepper } from '@thestralui/ui/components/forms/stepper/system-stepper.native'
import { SystemToggle } from '@thestralui/ui/components/forms/switch/system-toggle.native'

const displayed = new Map<string, string>()
vi.mock('@thestralui/ui/styling/ports/native-controls', async (load) => {
  const MaterialInput = (props: { configuration: { kind: string; value: string } }) => {
    const encoded = JSON.stringify(props.configuration)
    useLayoutEffect(() => {
      // Fabric updates a native object prop only when its serialized contents change.
      const configuration = JSON.parse(encoded)
      displayed.set(configuration.kind, configuration.value)
    }, [encoded])
    return createElement('MaterialInput', props)
  }
  return {
    ...(await load<typeof import('@thestralui/ui/styling/ports/native-controls')>()),
    nativeControlView: () => MaterialInput,
  }
})
vi.mock('@thestralui/ui/styling/theme/useThemeName', async (load) => ({
  ...(await load<typeof import('@thestralui/ui/styling/theme/useThemeName')>()),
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
          fullWidth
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
      typography: undefined,
      titleTypography: undefined,
      direction: 'rtl',
      options,
      dark: true,
    })
    expect(segments.props.configuration).toMatchObject({
      fullWidth: true,
      typography: undefined,
      titleTypography: undefined,
    })
    expect(calendar.props.configuration).toMatchObject({
      value: String(date.getTime()),
      min: date.getTime(),
      mode: 'datetime',
    })
    expect(slider.props.configuration).toMatchObject({ value: '8', max: 16, step: 3 })
    expect(stepper.props.configuration.step).toBe(1)
    await act(async () =>
      calendar.props.onInputSize({ nativeEvent: { width: 183.5, height: 48 } })
    )
    expect(calendar.props.style[0]).toMatchObject({ width: 184, maxWidth: '100%' })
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

test('a stepper edit in transit cannot replace a newly typed bill amount', async () => {
  const change = vi.fn()
  const field = (value: number) => (
    <SystemStepper
      label="Bill amount"
      min={0.05}
      max={1000.05}
      value={value}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(2.05))
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const send = (previousValue: string, value: string) =>
      host.props.onInputChange({ nativeEvent: { value, previousValue } })
    await act(async () => tree.update(field(50.05)))
    await act(async () => send('2.05', '3.05'))
    expect(change).not.toHaveBeenCalled()
    expect(host.props.configuration).toMatchObject({ value: '50.05', revision: 1 })
    await act(async () => send('50.05', '51.05'))
    expect(change.mock.calls).toEqual([[51.05]])
    await act(async () => tree.update(field(42.05)))
    await act(async () => send('51.05', '52.05'))
    expect(change.mock.calls).toEqual([[51.05]])
    expect(host.props.configuration).toMatchObject({ value: '42.05', revision: 3 })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an emitted step belongs to the control and numeric grid that generated it', async () => {
  const change = vi.fn()
  const field = (testID: string, step: number) => (
    <SystemStepper
      testID={testID}
      label="Amount"
      min={0}
      max={100}
      step={step}
      value={20}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('first', 10))
  })
  try {
    const host = () => tree.root.find((node) => String(node.type) === 'MaterialInput')
    const context = () => host().props.configuration.stepContext
    const send = (stepContext: string, value: string) =>
      host().props.onInputChange({
        nativeEvent: { value, previousValue: '20', stepContext },
      })
    const initial = context()
    await act(async () => tree.update(field('first', 1)))
    await act(async () => send(initial, '30.0'))
    expect(change).not.toHaveBeenCalled()
    const edited = context()
    await act(async () => tree.update(field('second', 1)))
    await act(async () => send(edited, '21.0'))
    expect(change).not.toHaveBeenCalled()
    await act(async () => send(context(), '21.0'))
    expect(change.mock.calls).toEqual([[21]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('the Material thumb receives localized value text only for the matching position', async () => {
  const field = (value: number, text: string) => (
    <SystemSlider
      label="نطاق البحث"
      direction="rtl"
      min={1}
      max={20}
      step={1}
      value={value}
      androidValueText={text}
      onValueChange={vi.fn()}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(5, '٥ كم'))
  })
  try {
    const current = () =>
      tree.root.find((node) => String(node.type) === 'MaterialInput').props.configuration
    expect(current()).toMatchObject({ value: '5', androidValueText: '٥ كم' })
    await act(async () => tree.update(field(6, '٦ كم')))
    expect(current()).toMatchObject({ value: '6', androidValueText: '٦ كم' })
    await act(async () => tree.update(field(21, '٢١ كم')))
    expect(current().value).toBe('20')
    expect(current().androidValueText).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a queued swatch confirmation cannot overwrite a replacement color', async () => {
  const change = vi.fn()
  const field = (value: string, disabled = false) => (
    <SystemColorWell
      label="لون القائمة"
      direction="rtl"
      disabled={disabled}
      value={value}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('#123456'))
  })
  try {
    const host = tree.root.find((n) => String(n.type) === 'MaterialInput')
    const send = (previousValue: string) =>
      host.props.onInputChange({ nativeEvent: { value: '#3A95D5', previousValue } })
    await act(async () => tree.update(field('#ABCDEF')))
    await act(async () => send('#123456'))
    expect(change).not.toHaveBeenCalled()
    await act(async () => tree.update(field('#ABCDEF', true)))
    await act(async () => send('#ABCDEF'))
    expect(change).not.toHaveBeenCalled()
    await act(async () => tree.update(field('#ABCDEF')))
    await act(async () => send('#abcdef'))
    expect(change.mock.calls).toEqual([['#3a95d5']])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an old dialog choice cannot replace a category assigned while the event was queued', async () => {
  const change = vi.fn()
  const options = ['Dining', 'Movies', 'Sports'].map((value) => ({ label: value, value }))
  const field = (value: string) => (
    <SystemPicker
      label="Category"
      options={options}
      value={value}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('Dining'))
  })
  try {
    const host = tree.root.find((n) => String(n.type) === 'MaterialInput')
    const send = (dialogValue: string) =>
      host.props.onInputChange({
        nativeEvent: { value: 'Movies', previousValue: 'Dining', dialogValue },
      })
    await act(async () => tree.update(field('Sports')))
    await act(async () => send('Dining'))
    expect(change).not.toHaveBeenCalled()
    await act(async () => send('Sports'))
    expect(change.mock.calls).toEqual([['Movies']])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an in-flight date edit cannot overwrite a replacement appointment', async () => {
  const change = vi.fn()
  const original = new Date(2026, 11, 10, 11, 0)
  const replacement = new Date(2026, 11, 10, 11, 30)
  const chosen = new Date(2026, 11, 10, 12, 0)
  const field = (value: Date) => (
    <SystemDatePicker
      label="Arrival"
      value={value}
      mode="datetime"
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(original))
  })
  try {
    const host = tree.root.find((n) => String(n.type) === 'MaterialInput')
    const send = (previous: Date) =>
      host.props.onInputChange({
        nativeEvent: {
          previousValue: String(previous.getTime()),
          value: String(chosen.getTime()),
        },
      })
    await act(async () => tree.update(field(replacement)))
    await act(async () => send(original))
    expect(change).not.toHaveBeenCalled()
    await act(async () => send(replacement))
    expect(change.mock.calls).toEqual([[chosen]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a queued confirmation belongs to the date or clock mode that produced it', async () => {
  const change = vi.fn()
  const start = new Date(2026, 11, 10, 11, 0)
  const day = new Date(2026, 11, 11, 11, 0)
  const hour = new Date(2026, 11, 10, 12, 0)
  const field = (mode?: 'date' | 'time' | 'datetime') => (
    <SystemDatePicker
      testID="input-start"
      label="Starts at"
      mode={mode}
      value={start}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('time'))
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    // MaterialInputView echoes the optional context at emission. Fabric
    // can dispatch the event to newer props on this same native field.
    const queued = (selection: Date) => {
      const { testID, value, stepContext } = host.props.configuration
      const nativeEvent = {
        inputID: testID,
        previousValue: value,
        value: String(selection.getTime()),
        ...(stepContext != null && { stepContext }),
      }
      return () => host.props.onInputChange({ nativeEvent })
    }
    const clock = queued(hour)
    const earlierClock = queued(hour)
    await act(async () => tree.update(field('date')))
    await act(async () => clock())
    expect(change).not.toHaveBeenCalled()
    await act(async () => tree.update(field('time')))
    await act(async () => earlierClock())
    expect(change).not.toHaveBeenCalled()
    const liveClock = queued(hour)
    await act(async () => tree.update(field('time')))
    await act(async () => liveClock())
    expect(change.mock.calls).toEqual([[hour]])
    change.mockClear()
    await act(async () => tree.update(field('date')))
    const calendar = queued(day)
    await act(async () => tree.update(field('datetime')))
    await act(async () => calendar())
    expect(change).not.toHaveBeenCalled()
    const appointment = queued(hour)
    await act(async () => tree.update(field()))
    await act(async () => appointment())
    expect(change).not.toHaveBeenCalled()
    const current = queued(day)
    await act(async () => tree.update(field('date')))
    await act(async () => current())
    expect(change.mock.calls).toEqual([[day]])
  } finally {
    await act(async () => tree.unmount())
  }
})

// Keep the payload from the native field but dispatch to its current listener,
// as Fabric does when React commits a new configuration before delivery.
function queueEdit(host: ReactTestInstance, value: string, previous?: string) {
  const {
    testID,
    value: owner,
    stepContext,
    kind,
    presentation,
  } = host.props.configuration
  const dialog =
    kind === 'date' ||
    kind === 'color' ||
    (kind === 'picker' && (presentation ?? 'menu') === 'menu')
  const nativeEvent = {
    inputID: testID,
    stepContext,
    previousValue: previous ?? owner,
    value,
    dialogValue: dialog ? owner : undefined,
  }
  return () => host.props.onInputChange({ nativeEvent })
}

test.each(['field', 'disabled'])(
  'a Material %s state round trip does not revive earlier edits',
  async (boundary) => {
    const change = vi.fn()
    const options = ['a', 'b'].map((value) => ({ label: value, value }))
    const fields = (away: boolean) => {
      const props = {
        label: 'Preference',
        testID: away && boundary === 'field' ? 'second' : 'first',
        disabled: away && boundary === 'disabled',
        onValueChange: change,
      }
      return (
        <>
          <SystemPicker {...props} value="a" options={options} />
          <SystemSegmentedControl {...props} value="a" options={options} />
          <SystemToggle {...props} value={false} />
          <SystemColorWell {...props} value="#000000" />
          <SystemSlider {...props} value={2} step={1} />
          <SystemStepper {...props} value={2} />
          <SystemDatePicker {...props} value={new Date(1000)} />
        </>
      )
    }
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(fields(false))
    })
    try {
      const edits = () => {
        const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
        return ['b', 'b', 'true', '#abcdef', '3', '3', '2000'].map((value, index) =>
          queueEdit(hosts[index], value)
        )
      }
      const stale = edits()
      await act(async () => tree.update(fields(true)))
      await act(async () => tree.update(fields(false)))
      await act(async () => stale.forEach((send) => send()))
      expect(change).not.toHaveBeenCalled()
      const current = edits()
      await act(async () => tree.update(fields(false)))
      await act(async () => current.forEach((send) => send()))
      expect(change.mock.calls).toEqual([
        ['b'],
        ['b'],
        [true],
        ['#abcdef'],
        [3],
        [3],
        [new Date(2000)],
      ])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('restoring a dialog value or numeric grid keeps superseded edits retired', async () => {
  const change = vi.fn()
  const fields = (away: boolean) => (
    <>
      <SystemPicker
        label="Plan"
        value={away ? 'c' : 'a'}
        onValueChange={change}
        options={['a', 'b', 'c'].map((value) => ({ label: value, value }))}
      />
      <SystemColorWell
        label="Color"
        value={away ? '#123456' : '#ffffff'}
        onValueChange={change}
      />
      <SystemDatePicker
        label="Date"
        value={new Date(away ? 3000 : 1000)}
        onValueChange={change}
      />
      <SystemSlider label="Radius" value={2} step={away ? 2 : 1} onValueChange={change} />
      <SystemStepper
        label="Guests"
        value={2}
        max={away ? 10 : 8}
        onValueChange={change}
      />
      <SystemStepper label="Amount" value={away ? 5 : 2} onValueChange={change} />
    </>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(fields(false))
  })
  try {
    const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
    const edits = () =>
      ['b', '#abcdef', '2000', '3', '3', '3'].map((value, index) =>
        queueEdit(hosts[index], value)
      )
    const stale = edits()
    await act(async () => tree.update(fields(true)))
    await act(async () => tree.update(fields(false)))
    await act(async () => stale.forEach((send) => send()))
    expect(change).not.toHaveBeenCalled()
    await act(async () => edits().forEach((send) => send()))
    expect(change.mock.calls).toEqual([
      ['b'],
      ['#abcdef'],
      [new Date(2000)],
      [3],
      [3],
      [3],
    ])
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['replacement', 'restoration'] as const)(
  'an independent owner %s retires pending Material choices, switch edits and thumb moves',
  async (action) => {
    const change = vi.fn()
    const options = ['a', 'b', 'c'].map((value) => ({ value, label: value }))
    const fields = (replacement: boolean) => {
      const props = {
        label: 'Category',
        value: replacement ? 'c' : 'a',
        onValueChange: change,
        options,
      }
      return (
        <>
          <SystemPicker {...props} presentation="inline" />
          <SystemPicker {...props} presentation="wheel" />
          <SystemSegmentedControl {...props} />
          <SystemToggle label="Alerts" value={replacement} onValueChange={change} />
          <SystemSlider
            label="Radius"
            value={replacement ? 9 : 2}
            onValueChange={change}
          />
        </>
      )
    }
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(fields(false))
    })
    try {
      const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
      const pending = ['b', 'b', 'b', 'true', '3.0'].map((value, i) =>
        queueEdit(hosts[i], value)
      )
      await act(async () => tree.update(fields(true)))
      if (action === 'restoration') await act(async () => tree.update(fields(false)))
      await act(async () => pending.forEach((send) => send()))
      expect(change.mock.calls).toEqual([])
      const fresh = ['b', 'b', 'b', String(action === 'restoration'), '3.0']
      await act(async () => fresh.forEach((value, i) => queueEdit(hosts[i], value)()))
      expect(change.mock.calls).toEqual([
        ['b'],
        ['b'],
        ['b'],
        [action === 'restoration'],
        [3],
      ])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('rapid Material edits stay live while native catches up with each owner commit', async () => {
  const change = vi.fn()
  const options = ['a', 'b', 'c'].map((value) => ({ value, label: value }))
  function Form() {
    const [value, setValue] = useState('a')
    const [enabled, setEnabled] = useState(false)
    const [radius, setRadius] = useState(2)
    return (
      <>
        <SystemSegmentedControl
          label="Category"
          options={options}
          value={value}
          onValueChange={(v) => {
            change(v)
            setValue(v)
          }}
        />
        <SystemToggle
          label="Alerts"
          value={enabled}
          onValueChange={(v) => {
            change(v)
            setEnabled(v)
          }}
        />
        <SystemSlider
          label="Radius"
          value={radius}
          step={1}
          onValueChange={(v) => {
            change(v)
            setRadius(v)
          }}
        />
      </>
    )
  }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(<Form />)
  })
  try {
    const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
    const enqueue = (values: string[], previous?: string[]) => {
      const edits = values.map((value, i) => queueEdit(hosts[i], value, previous?.[i]))
      return () => edits.forEach((edit) => edit())
    }
    const initial = ['a', 'false', '2']
    const first = ['b', 'true', '3.0']
    const second = ['c', 'false', '4.0']
    const start = enqueue(first)
    const advance = enqueue(second, first)
    const reverse = enqueue(first, second)
    await act(async () => start())
    // Android receives the first commit while two earlier moves are still in flight.
    const finish = enqueue(initial)
    await act(async () => advance())
    await act(async () => reverse())
    await act(async () => finish())
    expect(change.mock.calls.map(([v]) => v)).toEqual([
      'b',
      true,
      3,
      'c',
      false,
      4,
      'b',
      true,
      3,
      'a',
      false,
      2,
    ])
    expect(hosts.map((host) => host.props.configuration.value)).toEqual(initial)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('each token in a partially acknowledged dialog sequence can finish its last edit', async () => {
  const change = vi.fn()
  const hour = (h: number) => new Date(2026, 11, 11, h)
  const options = ['a', 'b', 'c', 'd'].map((value) => ({ value, label: value }))
  function Form() {
    const [choice, setChoice] = useState('a')
    const [date, setDate] = useState(hour(10))
    const [color, setColor] = useState('#111111')
    return (
      <>
        <SystemPicker
          label="Category"
          options={options}
          value={choice}
          onValueChange={setChoice}
        />
        <SystemDatePicker
          label="Arrival"
          mode="time"
          value={date}
          onValueChange={setDate}
        />
        <SystemColorWell
          label="Color"
          value={color}
          onValueChange={(next) => {
            change(next)
            setColor(next)
          }}
        />
      </>
    )
  }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(<Form />)
  })
  try {
    const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
    const values = () => hosts.map((host) => host.props.configuration.value)
    const enqueue = (targets: string[], previous?: string[]) => {
      const edits = targets.map((value, i) => queueEdit(hosts[i], value, previous?.[i]))
      return () => edits.forEach((edit) => edit())
    }
    const first = ['b', String(+hour(11)), '#222222']
    const second = ['c', String(+hour(12)), '#333333']
    const third = ['d', String(+hour(13)), '#444444']
    const choose = enqueue(first)
    const next = enqueue(second, first)
    await act(async () => choose())
    expect(values()).toEqual(first)
    // The first render reaches Android before the second edit reaches React.
    const finish = enqueue(third)
    await act(async () => next())
    expect(values()).toEqual(second)
    await act(async () => finish())
    expect(values()).toEqual(third)
    expect(change.mock.calls).toEqual([['#222222'], ['#333333'], ['#444444']])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('declining a queued dialog edit ends its unacknowledged sequence', async () => {
  const change = vi.fn()
  const options = ['a', 'b', 'c', 'd'].map((value) => ({ label: value, value }))
  function Form() {
    const [choice, setChoice] = useState('a')
    return (
      <SystemPicker
        label="Plan"
        value={choice}
        options={options}
        onValueChange={(value) => {
          change(value)
          if (value !== 'c') setChoice(value)
        }}
      />
    )
  }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(<Form />)
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const first = queueEdit(host, 'b')
    const declined = queueEdit(host, 'c', 'b')
    const stale = queueEdit(host, 'd', 'c')
    await act(async () => first())
    await act(async () => declined())
    await act(async () => stale())
    expect(change.mock.calls).toEqual([['b'], ['c']])
    expect(host.props.configuration.value).toBe('b')
    await act(async () => queueEdit(host, 'd')())
    expect(change.mock.calls).toEqual([['b'], ['c'], ['d']])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a calendar confirmation following a same-day adjustment keeps the final day', async () => {
  const original = new Date(2026, 11, 11, 9)
  const earlier = new Date(2026, 11, 10, 9)
  const later = new Date(2026, 11, 12, 9)
  const limit = new Date(2026, 11, 10, 12)
  function Form({ minimum }: { minimum: Date }) {
    const [value, setValue] = useState(original)
    return (
      <SystemDatePicker
        label="Day"
        minimumDate={minimum}
        value={value}
        onValueChange={setValue}
      />
    )
  }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(<Form minimum={earlier} />)
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const first = queueEdit(host, String(+earlier))
    const finish = queueEdit(host, String(+later), String(+earlier))
    await act(async () => tree.update(<Form minimum={limit} />))
    await act(async () => first())
    expect(host.props.configuration.value).toBe(String(+limit))
    await act(async () => finish())
    expect(host.props.configuration.value).toBe(String(+later))
  } finally {
    await act(async () => tree.unmount())
  }
})

test('live edits survive a slider acknowledgement, color case and a same-day limit update', async () => {
  const change = vi.fn()
  const start = new Date(2026, 11, 10, 10)
  const limit = new Date(2026, 11, 10, 12)
  const fields = (updated: boolean) => (
    <>
      <SystemSlider
        label="Radius"
        value={updated ? 3 : 2}
        step={1}
        onValueChange={change}
      />
      <SystemColorWell
        label="Color"
        value={updated ? '#FFFFFF' : '#ffffff'}
        onValueChange={change}
      />
      <SystemDatePicker
        label="Date"
        value={start}
        minimumDate={updated ? limit : start}
        onValueChange={change}
      />
    </>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(fields(false))
  })
  try {
    const [slider, color, date] = tree.root.findAll(
      (node) => String(node.type) === 'MaterialInput'
    )
    const move = queueEdit(slider, '4', '3')
    const choose = queueEdit(color, '#123456')
    const confirm = queueEdit(date, String(+start + 60000))
    await act(async () => tree.update(fields(true)))
    await act(async () => {
      move()
      choose()
      confirm()
    })
    expect(change.mock.calls).toEqual([[4], ['#123456'], [limit]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('two clock confirmations before React responds keep the final choice', async () => {
  const change = vi.fn()
  const initial = new Date(2026, 11, 10, 12)
  const later = new Date(2026, 11, 10, 13)
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <SystemDatePicker
        label="Starts at"
        mode="time"
        value={initial}
        onValueChange={change}
      />
    )
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const first = queueEdit(host, String(+later))
    const reverse = queueEdit(host, String(+initial), String(+later))
    await act(async () => {
      first()
      reverse()
    })
    expect(change.mock.calls).toEqual([[later], [initial]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['same batch', 'split commit', 'independent replacement'] as const)(
  'queued dialog reversals respect a controlled %s',
  async (delivery) => {
    const change = vi.fn()
    const initial = new Date(2026, 11, 10, 12)
    const later = new Date(2026, 11, 10, 13)
    const options = ['a', 'b', 'c'].map((value) => ({ label: value, value }))
    let replace!: (date: Date, category: string, color: string) => void
    function Form() {
      const [date, setDate] = useState(initial)
      const [category, setCategory] = useState('a')
      const [color, setColor] = useState('#112233')
      useLayoutEffect(() => {
        replace = (day, choice, swatch) => {
          setDate(day)
          setCategory(choice)
          setColor(swatch)
        }
      }, [])
      return (
        <>
          <SystemDatePicker
            label="Starts at"
            mode="time"
            value={date}
            onValueChange={(next) => {
              change(next)
              setDate(next)
            }}
          />
          <SystemPicker
            label="Category"
            options={options}
            value={category}
            onValueChange={(next) => {
              change(next)
              setCategory(next)
            }}
          />
          <SystemColorWell
            label="Color"
            value={color}
            onValueChange={(next) => {
              change(next)
              setColor(next)
            }}
          />
        </>
      )
    }
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(<Form />)
    })
    try {
      const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
      const start = [String(+initial), 'a', '#112233']
      const end = [String(+later), 'b', '#abcdef']
      const values = () => hosts.map((host) => host.props.configuration.value)
      const enqueue = (to: string[], from: string[]) => {
        const edits = hosts.map((host, i) => queueEdit(host, to[i], from[i]))
        return () => edits.forEach((edit) => edit())
      }
      // Android emitted every edit before receiving any React updates.
      const first = enqueue(end, start)
      const reverse = enqueue(start, end)
      await act(async () => {
        first()
        if (delivery === 'same batch') reverse()
      })
      if (delivery !== 'same batch') {
        expect(values()).toEqual(end)
        expect(change.mock.calls).toEqual([[later], ['b'], ['#abcdef']])
        if (delivery === 'independent replacement') {
          // Even restoring the last acknowledged values cannot restore the queue.
          await act(async () => replace(new Date(+later + 60000), 'c', '#fedcba'))
          await act(async () => replace(later, 'b', '#abcdef'))
          await act(async () => reverse())
          expect(values()).toEqual(end)
          expect(change).toHaveBeenCalledTimes(3)
          await act(async () => enqueue(start, end)())
        } else {
          await act(async () => reverse())
        }
      }
      expect(values()).toEqual(start)
      expect(change.mock.calls).toEqual([
        [later],
        ['b'],
        ['#abcdef'],
        [initial],
        ['a'],
        ['#112233'],
      ])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['menu', 'inline', 'wheel', 'segments'] as const)(
  'queued %s choices follow option identity across label refreshes and replacement',
  async (presentation) => {
    const change = vi.fn()
    const field = (testID: string, label: string) => {
      const props = {
        testID: 'slot',
        label: 'Time slot',
        value: '0',
        options: [
          { value: '0', label: 'Any', testID: 'any' },
          { value: '1', label, testID },
        ],
        onValueChange: change,
      }
      return presentation === 'segments' ? (
        <SystemSegmentedControl {...props} />
      ) : (
        <SystemPicker {...props} presentation={presentation} />
      )
    }
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(field('morning', 'Morning'))
    })
    try {
      const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
      const live = queueEdit(host, '1')
      await act(async () => tree.update(field('morning', 'صباحًا')))
      await act(async () => live())
      expect(change.mock.calls).toEqual([['1']])
      change.mockClear()
      const replaced = queueEdit(host, '1')
      const restored = queueEdit(host, '1')
      await act(async () => tree.update(field('evening', 'مساءً')))
      await act(async () => replaced())
      await act(async () => tree.update(field('morning', 'Morning')))
      await act(async () => restored())
      expect(change).not.toHaveBeenCalled()
      await act(async () => queueEdit(host, '1')())
      expect(change.mock.calls).toEqual([['1']])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a queued calendar confirmation cannot escape updated booking limits', async () => {
  const change = vi.fn()
  const date = new Date(2026, 11, 10, 16, 30)
  const later = new Date(2026, 11, 11, 16, 30)
  const end = new Date(2026, 11, 12, 16, 30)
  const field = (minimumDate: Date, maximumDate: Date) => (
    <SystemDatePicker
      label="Arrival"
      value={later}
      mode="datetime"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(date, end))
  })
  try {
    const host = tree.root.find((n) => String(n.type) === 'MaterialInput')
    const send = (value: string) => host.props.onInputChange({ nativeEvent: { value } })
    await act(async () => tree.update(field(later, end)))
    await act(async () => {
      send(String(date.getTime()))
      send(String(end.getTime() + 1))
      send(String(end.getTime()))
    })
    expect(change.mock.calls).toEqual([[end]])
    await act(async () => tree.update(field(end, date)))
    expect(host.props.configuration).toMatchObject({
      min: end.getTime(),
      max: end.getTime(),
    })
    const invalid = new Date(Number.NaN)
    await act(async () => tree.update(field(invalid, invalid)))
    expect(host.props.configuration.min).toBeUndefined()
    expect(host.props.configuration.max).toBeUndefined()
    await act(async () => {
      send('')
      send(' ')
      send('1.5')
      send('8640000000000001')
      send('-1')
      send('0')
    })
    expect(change.mock.calls).toEqual([[end], [new Date(-1)], [new Date(0)]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('only a calendar can preserve the local day when the legal time changes', async () => {
  const change = vi.fn()
  const start = new Date(2026, 11, 10, 10)
  const noon = new Date(2026, 11, 10, 12)
  const end = new Date(2026, 11, 10, 14)
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        {([undefined, 'date', 'time', 'datetime'] as const).map((mode) => (
          <SystemDatePicker
            key={mode ?? 'default'}
            label="Starts at"
            mode={mode}
            value={start}
            minimumDate={start}
            maximumDate={end}
            onValueChange={change}
          />
        ))}
      </>
    )
  })
  try {
    const hosts = tree.root.findAll((n) => String(n.type) === 'MaterialInput')
    expect(hosts).toHaveLength(4)
    for (const host of hosts) {
      change.mockClear()
      await act(async () => {
        for (const ms of [
          new Date(2026, 11, 9, 20).getTime(),
          start.getTime() - 1,
          noon.getTime(),
          end.getTime() + 1,
          new Date(2026, 11, 11, 8).getTime(),
        ]) {
          host.props.onInputChange({ nativeEvent: { value: String(ms) } })
        }
      })
      const calendar = (host.props.configuration.mode ?? 'date') === 'date'
      expect(change.mock.calls).toEqual(calendar ? [[start], [noon], [end]] : [[noon]])
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('rapid edits can return to the controlled option or slider tick before React responds', async () => {
  const change = vi.fn()
  const options = [
    { value: 'all', label: 'All' },
    { value: 'food', label: 'Food' },
  ]
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemSegmentedControl
          label="Gallery"
          value="all"
          options={options}
          onValueChange={change}
        />
        <SystemPicker
          label="Category"
          value="all"
          options={options}
          onValueChange={change}
        />
        <SystemSlider
          label="Radius"
          value={2}
          min={0}
          max={10}
          step={1}
          onValueChange={change}
        />
      </>
    )
  })
  try {
    const hosts = tree.root.findAll((n) => String(n.type) === 'MaterialInput')
    await act(async () => {
      for (const host of hosts.slice(0, 2)) {
        host.props.onInputChange({ nativeEvent: { value: 'food' } })
        host.props.onInputChange({ nativeEvent: { value: 'all', previousValue: 'food' } })
        host.props.onInputChange({ nativeEvent: { value: 'all', previousValue: 'all' } })
      }
      const move = (value: string, previousValue?: string) =>
        hosts[2].props.onInputChange({ nativeEvent: { value, previousValue } })
      move('3.0')
      move('3.05', '3.0')
      move('2.0', '3.05')
    })
    expect(change.mock.calls).toEqual([['food'], ['all'], ['food'], ['all'], [3], [2]])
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

test('Material edits retain tiny steps, wide endpoints and a partial final interval', async () => {
  const change = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemSlider
          label="Origin"
          min={-1.5e308}
          max={1.5e308}
          value={0}
          step={1e307}
          onValueChange={change}
        />
        <SystemStepper
          label="Precision"
          min={0}
          max={4e-12}
          value={0}
          step={1e-12}
          onValueChange={change}
        />
        <SystemSlider
          label="Offset"
          min={0.25}
          max={1.6}
          value={0.25}
          step={0.5}
          onValueChange={change}
        />
      </>
    )
  })
  try {
    const hosts = tree.root.findAll((n) => String(n.type) === 'MaterialInput')
    const send = (index: number, value: string) =>
      hosts[index].props.onInputChange({ nativeEvent: { value } })
    await act(async () => {
      send(0, '-1.5E308')
      send(0, '1.5E308')
      send(0, 'Infinity')
      send(1, '1.0E-12')
      send(2, '1.6')
    })
    expect(change.mock.calls).toEqual([[-1.5e308], [1.5e308], [1e-12], [1.25]])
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

test('a measured Android stepper inherits its row alignment unless explicitly placed', async () => {
  const render = (override = false) => (
    <SystemStepper
      label="Amount"
      value={25}
      showValue={false}
      onValueChange={vi.fn()}
      style={override ? { alignSelf: 'flex-end' } : undefined}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(render())
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    await act(async () =>
      host.props.onInputSize({ nativeEvent: { width: 102, height: 48 } })
    )
    expect(Object.assign({}, ...host.props.style)).toMatchObject({
      alignSelf: 'auto',
      width: 102,
      height: 48,
    })
    await act(async () => tree.update(render(true)))
    expect(Object.assign({}, ...host.props.style).alignSelf).toBe('flex-end')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('inline Material pickers reserve all radio rows before native measurement', async () => {
  const change = vi.fn()
  const render = (
    count: number,
    columns: 1 | 2,
    presentation: 'inline' | 'menu' = 'inline'
  ) => (
    <SystemPicker
      label="Sort"
      value="3"
      options={Array.from({ length: count }, (_, index) => ({
        value: String(index),
        label: String(index),
      }))}
      presentation={presentation}
      direction={columns === 2 ? 'rtl' : 'ltr'}
      androidInlineColumns={columns}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(render(6, 1))
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const height = () => host.props.style[0].height
    const measure = (value: number) =>
      act(async () => host.props.onInputSize({ nativeEvent: { height: value } }))
    // The chosen fourth item must be in the initial Yoga frame, even on
    // restoration where the first layout precedes the size event.
    expect(height()).toBe(288)
    expect(host.props.configuration.value).toBe('3')
    await act(async () => tree.update(render(5, 2)))
    expect(height()).toBe(144)
    // Material may fall back to one column or wrap a long label.
    await measure(281.5)
    expect(height()).toBe(282)
    await measure(144)
    expect(height()).toBe(144)
    await act(async () => tree.update(render(6, 1)))
    await measure(144)
    expect(height()).toBe(288)
    await act(async () => tree.update(render(6, 1, 'menu')))
    await measure(48)
    expect(height()).toBe(48)
    await act(async () => tree.update(render(0, 2)))
    expect(height()).toBe(48)
    expect(change).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('inline columns and a fitted swatch keep their Android measurements local to the opted-in fields', async () => {
  const change = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemPicker
          label="Categories"
          options={[{ value: 'film', label: 'Film' }]}
          presentation="inline"
          androidInlineColumns={2}
          value="film"
          onValueChange={change}
        />
        <SystemColorWell
          label="Color"
          value="#987654"
          androidFitContent
          onValueChange={change}
        />
        <SystemColorWell label="Background" value="#654321" onValueChange={change} />
      </>
    )
  })
  try {
    const [choices, fitted, full] = tree.root.findAll(
      (n) => String(n.type) === 'MaterialInput'
    )
    expect(choices.props.configuration.androidInlineColumns).toBe(2)
    expect(fitted.props.configuration.androidFitContent).toBe(true)
    await act(async () => {
      for (const host of [fitted, full]) {
        host.props.onInputSize({ nativeEvent: { height: 68.5, width: 221.5 } })
      }
    })
    expect(fitted.props.style[0]).toMatchObject({
      height: 69,
      width: 222,
      maxWidth: '100%',
    })
    expect(full.props.style[0].width).toBeUndefined()
    expect(change).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Material text receives the custom family and the unscaled sp role', async () => {
  const { TypographyProvider } = await import('thestralui/styling')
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

test('Android Arabic role metrics update when the system font scale changes', async () => {
  const { TypographyProvider } = await import('thestralui/styling')
  const { Dimensions } = await import('react-native')
  const screen = { width: 1280, height: 800, scale: 2, fontScale: 1 }
  const listeners = new Set<Parameters<typeof Dimensions.addEventListener>[1]>()
  using dimensions = vi.spyOn(Dimensions, 'get').mockImplementation(() => screen)
  using changes = vi
    .spyOn(Dimensions, 'addEventListener')
    .mockImplementation((_, update) => {
      listeners.add(update)
      return { remove: () => listeners.delete(update) }
    })
  const resize = (fontScale: number) =>
    act(async () => {
      screen.fontScale = fontScale
      for (const notify of listeners) notify({ window: screen, screen })
    })
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <TypographyProvider language="ar-EG">
        <TypographyProvider scale={1.56}>
          <SystemStepper
            label="ضيوف"
            value={2}
            onValueChange={() => {}}
            typographyRole="label"
          />
        </TypographyProvider>
      </TypographyProvider>
    )
  })
  try {
    const role = () =>
      tree.root.find((node) => String(node.type) === 'MaterialInput').props.configuration
        .typography
    const initial = role()
    expect(dimensions).toHaveBeenCalledWith('window')
    expect(changes).toHaveBeenCalledTimes(1)
    expect(initial.size).toBeCloseTo(23.4)
    expect(initial.lineHeight).toBeCloseTo(29.25)
    await resize(2)
    expect(role().size).toBe(initial.size)
    expect(role().lineHeight).toBeCloseTo(46.8)
    await resize(1)
    expect(role().lineHeight).toBe(initial.lineHeight)
  } finally {
    await act(async () => tree.unmount())
  }
  expect(listeners.size).toBe(0)
})

test.each([
  { name: 'SystemSlider', Control: SystemSlider },
  { name: 'SystemStepper', Control: SystemStepper },
])(
  'Material $name reconciles a reversed burst and discards disabled edits on an offset grid',
  async ({ Control }) => {
    const change = vi.fn()
    const field = (value: number, disabled = false, max = 1.625e-6) => (
      <Control
        label="Amount"
        min={1.125e-6}
        max={max}
        step={1.25e-7}
        value={value}
        disabled={disabled}
        onValueChange={change}
      />
    )
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(field(1.375e-6))
    })
    const host = () => tree.root.find((node) => String(node.type) === 'MaterialInput')
    const send = (value: string, previousValue?: string) =>
      host().props.onInputChange({ nativeEvent: { value, previousValue } })
    try {
      await act(async () => {
        send('1.5E-6')
        send('1.50000001E-6', '1.5E-6')
        send('1.375E-6', '1.50000001E-6')
      })
      expect(change.mock.calls).toEqual([[1.5e-6], [1.375e-6]])
      expect(host().props.configuration).toMatchObject({
        value: '0.000001375',
        revision: 3,
      })
      await act(async () => tree.update(field(1.375e-6, true)))
      await act(async () => {
        send('1.5E-6')
        send('1.625E-6', '1.5E-6')
      })
      await act(async () => tree.update(field(1.125e-6, false, 1.125e-6)))
      await act(async () => send('1.375E-6'))
      expect(change).toHaveBeenCalledTimes(2)
      await act(async () => tree.update(field(1.5e-6)))
      await act(async () => send('1.625E-6'))
      expect(change.mock.calls).toEqual([[1.5e-6], [1.375e-6], [1.625e-6]])
      expect(host().props.configuration).toMatchObject({
        value: '0.0000015',
        revision: 7,
      })
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a queued Android adjustment belongs to its original slider and limits', async () => {
  const change = vi.fn()
  const field = (testID: string, max: number) => (
    <SystemSlider
      label="Radius"
      testID={testID}
      value={4}
      min={1}
      max={max}
      step={1}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('nearby', 20))
  })
  try {
    const host = () => tree.root.find((node) => String(node.type) === 'MaterialInput')
    const queued = (value: string) => {
      const { stepContext } = host().props.configuration
      return () =>
        host().props.onInputChange({
          nativeEvent: { value, previousValue: '4', stepContext },
        })
    }
    const beforeResize = queued('18.0')
    await act(async () => tree.update(field('nearby', 10)))
    const beforeReplacement = queued('7.0')
    await act(async () => tree.update(field('saved', 10)))
    await act(async () => {
      beforeResize()
      beforeReplacement()
    })
    expect(change).not.toHaveBeenCalled()
    expect(host().props.configuration.revision).toBe(2)
    await act(async () => queued('8.0')())
    expect(change.mock.calls).toEqual([[8]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('replacing a switch before delivery cannot toggle the new setting', async () => {
  const change = vi.fn()
  const field = (testID: string) => (
    <SystemToggle label={testID} testID={testID} value={false} onValueChange={change} />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('reminders'))
  })
  try {
    const host = () => tree.root.find((node) => String(node.type) === 'MaterialInput')
    const event = () => ({
      nativeEvent: {
        value: 'true',
        previousValue: 'false',
        inputID: host().props.configuration.testID,
      },
    })
    const old = event()
    await act(async () => tree.update(field('offers')))
    await act(async () => host().props.onInputChange(old))
    expect(change).not.toHaveBeenCalled()
    await act(async () => host().props.onInputChange(event()))
    expect(change.mock.calls).toEqual([[true]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a live slider accepts reversals between late moves from a previous grid', async () => {
  const change = vi.fn()
  // Keep the field and value identical. Only the permitted step changes.
  const field = (step: number) => (
    <SystemSlider
      label="Radius"
      testID="nearby"
      value={4}
      min={0}
      max={20}
      step={step}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(1))
  })
  try {
    const host = () => tree.root.find((node) => String(node.type) === 'MaterialInput')
    const old = host().props.configuration.stepContext
    await act(async () => tree.update(field(2)))
    const live = host().props.configuration.stepContext
    const send = (stepContext: string, previousValue: string, value: string) =>
      host().props.onInputChange({
        nativeEvent: { inputID: 'nearby', stepContext, previousValue, value },
      })
    await act(async () => {
      for (let i = 0; i < 25; i++) {
        send(old, '4', '9')
        send(live, '4', '6')
        send(old, '9', '3')
        send(live, '6', '4')
      }
    })
    expect(change.mock.calls).toEqual(Array.from({ length: 25 }, () => [[6], [4]]).flat())
    expect(host().props.configuration).toMatchObject({ value: '4', revision: 100 })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('declining the first Material edit retires queued continuations before the next gesture', async () => {
  const change = vi.fn()
  const options = ['a', 'b', 'c'].map((value) => ({ label: value, value }))
  const choice = { label: 'Plan', options, value: 'a', onValueChange: change }
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <>
        <SystemPicker {...choice} />
        <SystemPicker {...choice} presentation="inline" />
        <SystemPicker {...choice} presentation="wheel" />
        <SystemSegmentedControl {...choice} />
        <SystemToggle label="Alerts" value={false} onValueChange={change} />
        <SystemSlider label="Radius" value={1} step={1} onValueChange={change} />
        <SystemColorWell label="Accent" value="#111111" onValueChange={change} />
        <SystemDatePicker label="Time" value={new Date(1000)} onValueChange={change} />
      </>
    )
  })
  try {
    const hosts = tree.root.findAll((node) => String(node.type) === 'MaterialInput')
    const first = ['b', 'b', 'b', 'b', 'true', '2.0', '#222222', '2000']
    const next = ['c', 'c', 'c', 'c', 'false', '3.0', '#333333', '3000']
    const propose = hosts.map((host, i) => queueEdit(host, first[i]))
    const future = hosts.map((host, i) => queueEdit(host, next[i], first[i]))
    await act(async () => propose.forEach((send) => send()))
    const expected = [
      ['b'],
      ['b'],
      ['b'],
      ['b'],
      [true],
      [2],
      ['#222222'],
      [new Date(2000)],
    ]
    expect(change.mock.calls).toEqual(expected)
    // React restored the original values. Native had already queued another
    // edit from each rejected value before receiving that correction.
    await act(async () => future.forEach((send) => send()))
    expect(change.mock.calls).toEqual(expected)
    await act(async () => hosts.forEach((host, i) => queueEdit(host, first[i])()))
    expect(change.mock.calls).toEqual([...expected, ...expected])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a queued Material callback cannot change a field after its host is removed', async () => {
  const change = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <SystemStepper testID="guests" label="Guests" value={2} onValueChange={change} />
    )
  })
  const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
  const { configuration, onInputChange } = host.props
  const nativeEvent = {
    inputID: 'guests',
    stepContext: configuration.stepContext,
    previousValue: '2',
    value: '3',
  }
  await act(async () => tree.unmount())
  await act(async () => onInputChange({ nativeEvent }))
  expect(change).not.toHaveBeenCalled()
})

test('a retained clock listener applies the latest date limits and owner callback', async () => {
  const retired = vi.fn()
  const active = vi.fn()
  const at = (hour: number) => new Date(2026, 11, 12, hour)
  const field = (minimum: number, change: (value: Date) => void) => (
    <SystemDatePicker
      label="Appointment"
      mode="datetime"
      value={at(15)}
      minimumDate={at(minimum)}
      onValueChange={change}
    />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(9, retired))
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const { onInputChange, configuration } = host.props
    const confirm = (hour: number) =>
      onInputChange({
        nativeEvent: {
          stepContext: configuration.stepContext,
          previousValue: configuration.value,
          dialogValue: configuration.value,
          value: String(+at(hour)),
        },
      })
    await act(async () => tree.update(field(12, active)))
    await act(async () => confirm(10))
    expect(retired).not.toHaveBeenCalled()
    expect(active).not.toHaveBeenCalled()
    await act(async () => confirm(13))
    expect(retired).not.toHaveBeenCalled()
    expect(active.mock.calls).toEqual([[at(13)]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an older Material listener without a context cannot overwrite a new amount', async () => {
  const change = vi.fn()
  const field = (amount: number) => (
    <SystemStepper label="Amount" value={amount} onValueChange={change} />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(2))
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const listener = host.props.onInputChange
    await act(async () => tree.update(field(20)))
    await act(async () => listener({ nativeEvent: { value: '3', previousValue: '2' } }))
    expect(change).not.toHaveBeenCalled()
    await act(async () =>
      host.props.onInputChange({ nativeEvent: { value: '21', previousValue: '20' } })
    )
    expect(change.mock.calls).toEqual([[21]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an unrelated old slider event cannot consume a live movement after an owner update', async () => {
  const change = vi.fn()
  const field = (step: number, value: number) => (
    <SystemSlider label="Radius" step={step} value={value} onValueChange={change} />
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field(2, 2))
  })
  try {
    const host = tree.root.find((node) => String(node.type) === 'MaterialInput')
    const unrelated = queueEdit(host, '8')
    await act(async () => tree.update(field(1, 2)))
    const last = queueEdit(host, '4', '3')
    await act(async () => tree.update(field(1, 3)))
    await act(async () => unrelated())
    expect(change).not.toHaveBeenCalled()
    await act(async () => last())
    expect(change.mock.calls).toEqual([[4]])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('the Material stepper receives separate catalog commands without changing its field label', async () => {
  const field = (label: string) => (
    <MessageProvider
      messages={{
        'stepper.decreaseNative': 'Réduire {label}',
        'stepper.increaseNative': 'Ajouter {label}',
      }}
    >
      <SystemStepper label={label} value={2} onValueChange={vi.fn()} />
    </MessageProvider>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field('voyageurs'))
  })
  try {
    const current = () =>
      tree.root.find((node) => String(node.type) === 'MaterialInput').props.configuration
    expect(current()).toMatchObject({
      label: 'voyageurs',
      decreaseLabel: 'Réduire voyageurs',
      increaseLabel: 'Ajouter voyageurs',
    })
    await act(async () => tree.update(field('billets $&')))
    expect(current()).toMatchObject({
      decreaseLabel: 'Réduire billets $&',
      increaseLabel: 'Ajouter billets $&',
    })
  } finally {
    await act(async () => tree.unmount())
  }
})
