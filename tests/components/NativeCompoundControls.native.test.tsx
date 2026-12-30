import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities, resolveControl } from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { focusFocusable } from 'thestralui/unstyled'
import type { ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestInstance,
} from 'react-test-renderer'
import {
  Accordion,
  Checkbox,
  Collapsible,
  createThestralUI,
  ListItem,
  RadioGroup,
  styled,
  Switch,
  Tabs,
  Text,
  ThestralUIProvider,
  Tooltip,
  TooltipSimple,
  View,
} from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const { I18nManager } = vi.hoisted(() => {
  const rn = require('react-native')
  rn.Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  rn.I18nManager ??= { isRTL: false }
  return rn
})

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = getNativeCapabilities().platform === 'android'
const disclosure = android ? 'MaterialListItemView' : 'SystemDisclosureView'
const input = android ? 'MaterialInputView' : 'SystemInputView'
const tabs = android ? 'MaterialTabsView' : 'SystemInputView'
const tooltip = android ? 'MaterialTooltipView' : 'TooltipView'
let tree: ReactTestRenderer | undefined

function scene(children: ReactNode) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

async function mount(children: ReactNode) {
  await act(async () => {
    tree = create(scene(children))
  })
  return tree!.root
}

function rowFrame(row: ReactTestInstance) {
  let parent = row.parent
  while (parent && typeof parent.type !== 'string') parent = parent.parent
  return parent!
}

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.restoreAllMocks()
})

test('without native, compound controls keep the React hosts and the spoken hint', async () => {
  const root = await mount(
    <>
      <Accordion type="single">
        <Accordion.Item value="a">
          <Accordion.Trigger testID="accordion">
            <Text>Room</Text>
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion>
      <Collapsible>
        <Collapsible.Trigger testID="collapsible">
          <Text>Details</Text>
        </Collapsible.Trigger>
      </Collapsible>
      <Tabs defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a" testID="tab">
            Room
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Checkbox testID="check" />
      <RadioGroup>
        <RadioGroup.Item testID="radio" value="a" />
      </RadioGroup>
      <TooltipSimple label="More information">
        <View testID="target" />
      </TooltipSimple>
    </>
  )
  for (const name of [input, tabs, disclosure]) {
    expect(root.findAllByType(name as never)).toHaveLength(0)
  }
  for (const testID of ['accordion', 'collapsible', 'tab', 'check', 'radio']) {
    expect(
      root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === testID
      )
    ).toHaveLength(1)
  }
  const host = root.findByType(tooltip as never)
  expect(host.props.text).toBe('More information')
  expect(host.findByProps({ testID: 'target' }).props.accessibilityHint).toBe(
    'More information'
  )
})

test('disclosures render the platform header and leave expansion and content in React', async () => {
  const change = vi.fn()
  const layout = vi.fn()
  const headerLayout = vi.fn()
  const root = await mount(
    <>
      <Accordion type="single" native collapsible onValueChange={change}>
        <Accordion.Item value="a">
          <Accordion.Header
            testID="room-heading"
            accessibilityHint="Room details"
            onLayout={headerLayout}
            style={{ marginBottom: 7 }}
          >
            <Accordion.Trigger testID="room">
              <Text>Room {4}</Text>
              <View aria-hidden>
                <Text>⌄</Text>
              </View>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>
            <Text testID="description">Quiet</Text>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion>
      <Collapsible native={['mobile']} defaultOpen disabled>
        <Collapsible.Trigger testID="details" onLayout={layout}>
          <Text>Details</Text>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Text testID="contents">Open</Text>
        </Collapsible.Content>
      </Collapsible>
    </>
  )
  const rows = root.findAllByType(disclosure as never)
  expect(rows).toHaveLength(2)
  const header = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'room-heading'
  )
  expect(header.props.role).toBe('heading')
  expect(header.props.accessibilityHint).toBe('Room details')
  expect(Object.assign({}, ...[header.props.style].flat(Infinity))).toMatchObject({
    marginBottom: 7,
  })
  const event = { nativeEvent: { layout: { width: 160, height: 44 } } }
  await act(async () => header.props.onLayout(event))
  expect(headerLayout).toHaveBeenCalledWith(event)
  expect(root.findByProps({ testID: 'contents' })).toBeTruthy()
  expect(root.findAllByProps({ testID: 'description' })).toHaveLength(0)
  if (android) {
    expect(resolveControl('Accordion').kind).toBe('drawn')
    expect(resolveControl('Collapsible').kind).toBe('drawn')
    expect(rows[0].props.configuration).toMatchObject({
      title: 'Room 4',
      heading: true,
      interactive: true,
    })
    expect(rows[1].props.configuration).toMatchObject({
      title: 'Details',
      heading: false,
      interactive: false,
    })
  }
  expect(rows[0].props.configuration).toMatchObject({
    label: 'Room 4',
    testID: 'room',
    expanded: false,
  })
  expect(rows[1].props.configuration).toMatchObject({
    label: 'Details',
    testID: 'details',
    expanded: true,
    disabled: true,
  })
  expect(rows[1].props.onActivate).toBeUndefined()
  await act(async () => rowFrame(rows[1]).props.onLayout(event))
  expect(layout).toHaveBeenCalledWith(event)
  await act(async () => rows[0].props.onActivate({ nativeEvent: {} }))
  expect(rows[0].props.configuration.expanded).toBe(true)
  expect(change).toHaveBeenCalledExactlyOnceWith('a')
  expect(root.findByProps({ testID: 'description' })).toBeTruthy()
})

test('both disclosure triggers apply only caller-supplied layout around the native row', async () => {
  const frame = {
    width: 136,
    maxWidth: 128,
    paddingHorizontal: 4,
    marginHorizontal: 8,
    alignSelf: 'flex-start',
    flexShrink: 1,
    style: { marginBottom: 5 },
  } as const
  const root = await mount(
    <View width={160}>
      <Accordion native type="single">
        <Accordion.Item value="a">
          <Accordion.Header>
            <Accordion.Trigger {...frame}>Room A</Accordion.Trigger>
          </Accordion.Header>
        </Accordion.Item>
      </Accordion>
      <Collapsible native>
        <Collapsible.Trigger {...frame}>Room B</Collapsible.Trigger>
      </Collapsible>
    </View>
  )
  const rows = root.findAllByType(disclosure as never)
  expect(rows).toHaveLength(2)
  for (const row of rows) {
    const style = Object.assign({}, ...[rowFrame(row).props.style].flat(Infinity))
    expect(style).toMatchObject({
      width: 136,
      maxWidth: 128,
      paddingLeft: 4,
      paddingRight: 4,
      marginLeft: 8,
      marginRight: 8,
      marginBottom: 5,
      alignSelf: 'flex-start',
      flexShrink: 1,
    })
    expect(style.paddingTop).toBeUndefined()
    expect(style.paddingBottom).toBeUndefined()
  }
})

test('a single open Accordion row stays enabled while closing is locked', async () => {
  const root = await mount(
    <Accordion native type="single" defaultValue="a">
      <Accordion.Item value="a">
        <Accordion.Header>
          <Accordion.Trigger testID="room-a">Room A</Accordion.Trigger>
        </Accordion.Header>
      </Accordion.Item>
      <Accordion.Item value="b">
        <Accordion.Header>
          <Accordion.Trigger testID="room-b">Room B</Accordion.Trigger>
        </Accordion.Header>
      </Accordion.Item>
    </Accordion>
  )
  const [first, second] = root.findAllByType(disclosure as never)
  expect(first.props.configuration).toMatchObject({
    testID: 'room-a',
    expanded: true,
    locked: true,
    disabled: false,
  })
  expect(first.props.onActivate).toBeUndefined()
  expect(second.props.configuration).toMatchObject({
    testID: 'room-b',
    expanded: false,
    locked: false,
    disabled: false,
  })
  await act(async () => second.props.onActivate({ nativeEvent: {} }))
  expect(first.props.configuration.expanded).toBe(false)
  expect(first.props.onActivate).toBeTypeOf('function')
  expect(second.props.configuration).toMatchObject({
    expanded: true,
    locked: true,
    disabled: false,
  })
  expect(second.props.onActivate).toBeUndefined()
})

test('rows respect layout direction and resize after native font measurements', async () => {
  const previous = I18nManager.isRTL
  Object.assign(I18nManager, { isRTL: true })
  try {
    const root = await mount(
      <>
        <Accordion native type="single" dir="ltr">
          <Accordion.Item value="a">
            <Accordion.Header>
              <Accordion.Trigger>Room A</Accordion.Trigger>
            </Accordion.Header>
          </Accordion.Item>
        </Accordion>
        <Collapsible native>
          <Collapsible.Trigger>Room B</Collapsible.Trigger>
        </Collapsible>
        <ListItem native title="Inbox" subTitle="Unread" />
      </>
    )
    const [first, second] = root.findAllByType(disclosure as never)
    const item = root
      .findAllByType((android ? 'MaterialListItemView' : 'SystemListItemView') as never)
      .at(-1)!
    expect(first.props.configuration.direction).toBe('ltr')
    expect(second.props.configuration.direction).toBe('rtl')
    expect(item.props.configuration.direction).toBe('rtl')
    for (const row of [first, second, item]) {
      const initial = row === item ? (android ? 72 : 60) : android ? 56 : 44
      for (const height of [initial, 180, initial]) {
        await act(async () => row.props.onInputSize({ nativeEvent: { height } }))
        expect(Object.assign({}, ...[row.props.style].flat(Infinity))).toMatchObject({
          minHeight: height,
          maxWidth: '100%',
          alignSelf: 'stretch',
        })
      }
    }
  } finally {
    Object.assign(I18nManager, { isRTL: previous })
  }
})

test('a custom Accordion trigger retains its heading when drawn', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = await mount(
    <Accordion native type="single" dir="rtl">
      <Accordion.Item value="a">
        <Accordion.Header testID="heading">
          <Accordion.Trigger onLongPress={vi.fn()}>
            <Text>More</Text>
          </Accordion.Trigger>
        </Accordion.Header>
      </Accordion.Item>
      <Accordion.Item value="b">
        <Accordion.Header>
          <Accordion.Trigger>Room</Accordion.Trigger>
        </Accordion.Header>
      </Accordion.Item>
    </Accordion>
  )
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('Accordion native'))
  const heading = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'heading'
  )
  expect(heading.props.role).toBe('heading')
  const [row] = root.findAllByType(disclosure as never)
  expect(row.props.configuration.direction).toBe('rtl')
})

test('a native Accordion render function selects the skinned fallback from its result', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const render = vi.fn(({ open }: { open: boolean }) =>
    open ? <Text>Close</Text> : <View testID="icon" />
  )
  const root = await mount(
    <>
      <Accordion type="single">
        <Accordion.Item value="drawn">
          <Accordion.Header>
            <Accordion.Trigger testID="drawn">
              <View />
            </Accordion.Trigger>
          </Accordion.Header>
        </Accordion.Item>
      </Accordion>
      <Accordion native type="single" collapsible>
        <Accordion.Item value="a">
          <Accordion.Header>
            <Accordion.Trigger testID="action">{render}</Accordion.Trigger>
          </Accordion.Header>
        </Accordion.Item>
      </Accordion>
    </>
  )
  const trigger = (testID: string) =>
    root.find((node) => typeof node.type === 'string' && node.props.testID === testID)
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('Accordion native'))
  expect(root.findAllByType(disclosure as never)).toHaveLength(0)
  expect(trigger('action').props.style).toEqual(trigger('drawn').props.style)
  expect(trigger('action').findByProps({ testID: 'icon' })).toBeTruthy()
  expect(render).toHaveBeenCalledWith({ open: false })
  await act(async () => {
    trigger('action').props.onResponderGrant(pressEvent())
    trigger('action').props.onResponderRelease(pressEvent())
  })
  expect(render).toHaveBeenCalledWith({ open: true })
  expect(root.findByType(disclosure as never).props.configuration.label).toBe('Close')
})

test('native Tabs keeps content in React, ignores disabled edits and accepts a valid selection', async () => {
  const change = vi.fn()
  const root = await mount(
    <Tabs native defaultValue="a" onValueChange={change}>
      <Tabs.List aria-label="Sections">
        <Tabs.Tab value="a">Map</Tabs.Tab>
        <>
          <Tabs.Tab value="b" testID="list">
            <Text>List {2}</Text>
          </Tabs.Tab>
          <Tabs.Tab value="c" disabled>
            Other
          </Tabs.Tab>
        </>
      </Tabs.List>
      <Tabs.Content value="a">
        <Text testID="map-content">Pins</Text>
      </Tabs.Content>
      <Tabs.Content value="b">
        <Text testID="list-content">Places</Text>
      </Tabs.Content>
    </Tabs>
  )
  const host = root.findByType(tabs as never)
  expect(host.props.configuration).toMatchObject({
    label: 'Sections',
    value: 'a',
    options: [
      { label: 'Map', value: 'a' },
      { label: 'List 2', value: 'b', testID: 'list' },
      { label: 'Other', value: 'c', disabled: true },
    ],
  })
  expect(root.findByProps({ testID: 'map-content' })).toBeTruthy()
  for (const value of ['c', 'gone', 'b']) {
    await act(async () => host.props.onInputChange({ nativeEvent: { value } }))
  }
  expect(change).toHaveBeenCalledExactlyOnceWith('b')
  expect(host.props.configuration.value).toBe('b')
  expect(root.findAllByProps({ testID: 'map-content' })).toHaveLength(0)
  expect(root.findByProps({ testID: 'list-content' })).toBeTruthy()
})

test('native checkbox and radio honor the platform selector, preserve mixed state and reject disabled edits', async () => {
  const changed = vi.fn()
  const other = android ? 'ios' : 'android'
  const root = await mount(
    <>
      <Checkbox
        native="mobile"
        disabled
        checked="indeterminate"
        onCheckedChange={changed}
      />
      <Checkbox native={other} />
      <RadioGroup native gap={8} defaultValue="large" disabled onValueChange={changed}>
        <RadioGroup.Item value="large" aria-label="Large" />
        <RadioGroup.Item value="small" aria-label="Small" />
      </RadioGroup>
      <RadioGroup native={other}>
        <RadioGroup.Item value="none" />
      </RadioGroup>
    </>
  )
  const controls = root.findAllByType(input as never)
  expect(controls).toHaveLength(3)
  for (const name of ['Checkbox', 'RadioGroup'] as const) {
    expect(resolveControl(name).kind).toBe(android ? 'native' : 'drawn')
  }
  expect(controls[0].props.configuration).toMatchObject({
    kind: 'checkbox',
    value: 'mixed',
    disabled: true,
  })
  expect(controls[1].props.configuration).toMatchObject({
    kind: android ? 'radio' : 'inline',
    ...(!android && { inlineIndicator: 'radio' }),
    value: 'true',
    disabled: true,
    label: android ? '' : 'Large',
    accessibilityLabel: 'Large',
  })
  for (const control of controls) {
    await act(async () => control.props.onInputChange({ nativeEvent: { value: 'true' } }))
  }
  expect(changed).not.toHaveBeenCalled()
})

test('contiguous iOS radio rows share one list with a trailing checkmark', async () => {
  const change = vi.fn()
  const root = await mount(
    <RadioGroup
      native
      gap={0}
      width="100%"
      aria-label="Time of day"
      defaultValue="pm"
      onValueChange={change}
    >
      <RadioGroup.Item value="am" aria-label="Morning" testID="morning" />
      <RadioGroup.Item value="pm" accessibilityLabel="Afternoon" />
      <RadioGroup.Item value="late" aria-label="Evening" disabled />
    </RadioGroup>
  )
  const controls = root.findAllByType(input as never)
  if (android) {
    expect(controls).toHaveLength(3)
    expect(controls[1].props.configuration).toMatchObject({
      kind: 'radio',
      value: 'true',
    })
    return
  }
  expect(controls).toHaveLength(1)
  const [list] = controls
  expect(list.props.configuration).toMatchObject({
    kind: 'inline',
    inlineIndicator: 'checkmark',
    value: 'pm',
    label: 'Time of day',
    options: [
      { value: 'am', label: 'Morning', testID: 'morning' },
      { value: 'pm', label: 'Afternoon' },
      { value: 'late', label: 'Evening', disabled: true },
    ],
  })
  for (const value of ['pm', 'late', 'missing', 'am']) {
    await act(async () => list.props.onInputChange({ nativeEvent: { value } }))
  }
  expect(change).toHaveBeenCalledExactlyOnceWith('am')
  expect(list.props.configuration.value).toBe('am')
})

test('custom radio items keep the disabled state and label supplied by their skin', async () => {
  const Unavailable = styled(RadioGroup.Item, {
    disabled: true,
    'aria-label': 'Unavailable',
  })
  const change = vi.fn()
  const root = await mount(
    <RadioGroup native onValueChange={change}>
      <Unavailable value="closed" />
      <RadioGroup.Item value="open" />
    </RadioGroup>
  )
  const controls = root.findAllByType(input as never)
  expect(controls).toHaveLength(2)
  const [closed, open] = controls
  expect(closed.props.configuration).toMatchObject({
    accessibilityLabel: 'Unavailable',
    disabled: true,
  })
  await act(async () => closed.props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(change).not.toHaveBeenCalled()
  await act(async () => open.props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(change).toHaveBeenCalledExactlyOnceWith('open')
})

test('native radio groups distinguish no selection from an empty value and reject disabled edits', async () => {
  const change = vi.fn()
  const choices = (disabled: boolean) => (
    <RadioGroup native disabled={disabled} onValueChange={change}>
      <RadioGroup.Item value="" aria-label="None" />
      <RadioGroup.Item value="all" aria-label="All" />
    </RadioGroup>
  )
  const root = await mount(choices(false))
  const controls = root.findAllByType(input as never)
  expect(controls).toHaveLength(android ? 2 : 1)
  const [none] = controls
  expect(none.props.configuration.value).toBe(android ? 'false' : false)
  await act(async () =>
    none.props.onInputChange({ nativeEvent: { value: android ? 'true' : '' } })
  )
  expect(change).toHaveBeenCalledExactlyOnceWith('')
  expect(none.props.configuration.value).toBe(android ? 'true' : '')
  await act(async () => tree!.update(scene(choices(true))))
  const all = android ? controls[1] : none
  expect(all.props.configuration.disabled).toBe(true)
  await act(async () =>
    all.props.onInputChange({ nativeEvent: { value: android ? 'true' : 'all' } })
  )
  expect(change).toHaveBeenCalledTimes(1)
  expect(none.props.configuration.value).toBe(android ? 'true' : '')
})

test('default compound tooltips show the explanation and preserve the accessible trigger name', async () => {
  const root = await mount(
    <>
      <Tooltip delay={150}>
        <Tooltip.Trigger>
          <View testID="open" />
        </Tooltip.Trigger>
        <Tooltip.Content>
          <Text>Open</Text>
        </Tooltip.Content>
      </Tooltip>
      <Tooltip>
        <Tooltip.Trigger aria-label="Edit">
          <View testID="edit" />
        </Tooltip.Trigger>
        <Tooltip.Content>Edit item</Tooltip.Content>
      </Tooltip>
      <Tooltip.Trigger aria-label="Delete">
        <View testID="delete" />
      </Tooltip.Trigger>
      <TooltipSimple native={false} label="Hidden">
        <View testID="hidden" />
      </TooltipSimple>
    </>
  )
  const hosts = root.findAllByType(tooltip as never)
  expect(hosts.map((host) => host.props.text)).toEqual(['Open', 'Edit item', 'Delete'])
  const edit = hosts[1].findByProps({ testID: 'edit' }).props
  expect(edit['aria-label'] ?? edit.accessibilityLabel).toBe('Edit')
  expect(edit.accessibilityHint).toBe('Edit item')
  expect(hosts[0].findByProps({ testID: 'open' }).props.accessibilityHint).toBe('Open')
  expect(root.findByProps({ testID: 'hidden' }).props.accessibilityHint).toBe('Hidden')
})

test('native tooltips use the platform interaction, keep a custom hint and respect platform selection', async () => {
  const root = await mount(
    <>
      <Tooltip native>
        <Tooltip.Trigger>
          <View testID="first" accessibilityHint="Opens map" />
        </Tooltip.Trigger>
        <Tooltip.Content>
          <Text>Map {2}</Text>
        </Tooltip.Content>
      </Tooltip>
      <TooltipSimple native={android ? 'ios' : 'android'} label="City">
        <View testID="second" />
      </TooltipSimple>
    </>
  )
  const host = root.findByType(tooltip as never)
  expect(host.props.text).toBe('Map 2')
  expect(host.findByProps({ testID: 'first' }).props.accessibilityHint).toBe('Opens map')
  expect(root.findByProps({ testID: 'second' }).props.accessibilityHint).toBe('City')
})

test('native check and radio activations reach press handlers and honor cancellation', async () => {
  const changed = vi.fn()
  const press = vi.fn((event: { preventDefault(): void }) => event.preventDefault())
  const root = await mount(
    <>
      <Checkbox native onPress={press} onCheckedChange={changed}>
        <Checkbox.Indicator />
      </Checkbox>
      <RadioGroup native defaultValue="a" onValueChange={changed}>
        <RadioGroup.Item value="a" onPress={press} />
        <RadioGroup.Item value="b" onPress={press}>
          <RadioGroup.Indicator />
        </RadioGroup.Item>
      </RadioGroup>
    </>
  )
  const controls = root.findAllByType(input as never)
  expect(controls).toHaveLength(3)
  for (const control of controls) {
    const event = {
      nativeEvent: { value: 'true' },
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true
      },
    }
    await act(async () => control.props.onInputChange(event))
    expect(press).toHaveBeenLastCalledWith(event)
    expect(event.defaultPrevented).toBe(true)
  }
  expect(changed).not.toHaveBeenCalled()
})

test('an associated label checks a mixed native checkbox', async () => {
  const changed = vi.fn()
  const root = await mount(
    <Checkbox
      native
      id="include"
      defaultChecked="indeterminate"
      onCheckedChange={changed}
    />
  )
  const control = root.findByType(input as never)
  expect(control.props.configuration.value).toBe('mixed')
  await act(async () => focusFocusable('include'))
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
  expect(control.props.configuration.value).toBe('true')
})

test('changing the native mode or adding an indicator preserves an uncontrolled checkbox selection', async () => {
  const change = vi.fn()
  const root = await mount(<Checkbox native onCheckedChange={change} />)
  const control = () => root.findByType(input as never)
  await act(async () => control().props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(change).toHaveBeenCalledExactlyOnceWith(true)
  await act(async () => {
    tree!.update(
      scene(
        <Checkbox native onCheckedChange={change}>
          <Checkbox.Indicator />
        </Checkbox>
      )
    )
  })
  expect(control().props.configuration.value).toBe('true')
  await act(async () => tree!.update(scene(<Checkbox onCheckedChange={change} />)))
  expect(root.findAllByType(input as never)).toHaveLength(0)
  await act(async () => tree!.update(scene(<Checkbox native onCheckedChange={change} />)))
  expect(control().props.configuration.value).toBe('true')
  expect(change).toHaveBeenCalledTimes(1)
})

test('drawn native checkbox fallbacks distinguish checked, mixed and empty states with symbols', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = await mount(
    <>
      <Checkbox native checked onLongPress={vi.fn()} />
      <Checkbox native checked="indeterminate" onLongPress={vi.fn()} />
      <Checkbox native checked={false} onLongPress={vi.fn()} />
    </>
  )
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('Checkbox native'))
  expect(root.findAllByType(input as never)).toHaveLength(0)
  const host = android ? 'MaterialSymbolView' : 'SystemSymbolView'
  const symbols = root.findAllByType(host as never)
  expect(symbols.map((symbol) => symbol.props.symbolName)).toEqual(['checkmark', 'minus'])
  for (const symbol of symbols) {
    expect(symbol.props.accessible).toBe(false)
    expect(symbol.props.pointerEvents).toBe('none')
  }
})

test('unsupported native interactions warn and preserve the authored React controls', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = await mount(
    <>
      <Tabs native orientation="vertical">
        <Tabs.List>
          <Tabs.Tab value="a" testID="vertical">
            Room
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Checkbox native checked>
        <Checkbox.Indicator>
          <Text testID="glyph">x</Text>
        </Checkbox.Indicator>
      </Checkbox>
      <RadioGroup native>
        <RadioGroup.Item value="a" testID="custom-radio" onLongPress={vi.fn()} />
      </RadioGroup>
      <Tooltip native delay={500}>
        <Tooltip.Trigger>
          <View testID="custom-hint" />
        </Tooltip.Trigger>
        <Tooltip.Content>
          <Text>Hint</Text>
        </Tooltip.Content>
      </Tooltip>
      <Collapsible native>
        <Collapsible.Trigger testID="custom-trigger" onLongPress={vi.fn()}>
          <Text>More</Text>
        </Collapsible.Trigger>
      </Collapsible>
    </>
  )
  for (const name of [input, tabs, tooltip, disclosure]) {
    expect(root.findAllByType(name as never)).toHaveLength(0)
  }
  for (const testID of ['vertical', 'glyph', 'custom-radio', 'custom-trigger']) {
    expect(root.findByProps({ testID })).toBeTruthy()
  }
  expect(root.findByProps({ testID: 'custom-hint' }).props.accessibilityHint).toBe('Hint')
  for (const component of ['Tabs', 'Checkbox', 'RadioGroup', 'Tooltip', 'Collapsible']) {
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(component + ' native'))
  }
})

test('a named tooltip trigger uses the matching native hint across a nested provider', async () => {
  const root = await mount(
    <Tooltip scope="outer">
      <Tooltip.Content scope="outer">Outer hint</Tooltip.Content>
      <Tooltip scope="inner">
        <Tooltip.Content scope="inner">Inner hint</Tooltip.Content>
        <Tooltip.Trigger scope="outer">
          <View testID="named" />
        </Tooltip.Trigger>
        <Tooltip.Trigger scope="inner">
          <View testID="local" />
        </Tooltip.Trigger>
      </Tooltip>
    </Tooltip>
  )
  expect(root.findByProps({ testID: 'named' }).props.accessibilityHint).toBe('Outer hint')
  expect(root.findByProps({ testID: 'local' }).props.accessibilityHint).toBe('Inner hint')
})

test.each(['horizontal', 'vertical'] as const)(
  'platform radio controls follow the %s group axis',
  async (orientation) => {
    const root = await mount(
      <View alignItems="center" testID="centered">
        <RadioGroup native orientation={orientation} testID="axis" width="100%">
          <RadioGroup.Item value="one" />
          <RadioGroup.Item value="two" />
        </RadioGroup>
      </View>
    )
    const frame = root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'axis'
    )
    const style = Object.assign({}, ...[frame.props.style].flat(Infinity))
    // A shrink-wrapped intermediate host would resolve this width against zero.
    expect(rowFrame(frame).props.testID).toBe('centered')
    expect(style.width).toBe('100%')
    expect(style.flexDirection).toBe(orientation === 'horizontal' ? 'row' : 'column')
    const controls = frame.findAllByType(input as never)
    expect(controls).toHaveLength(!android && orientation === 'vertical' ? 1 : 2)
    if (!android && orientation === 'horizontal') {
      for (const control of controls) {
        expect(Object.assign({}, ...[control.props.style].flat(Infinity))).toMatchObject({
          flex: 1,
          minWidth: 44,
        })
      }
    }
  }
)

test('native checkbox updates enabled state without replacing the checked value', async () => {
  const change = vi.fn()
  const checkbox = (disabled: boolean) => (
    <Checkbox
      native
      checked
      disabled={disabled}
      aria-label="Save"
      onCheckedChange={change}
    />
  )
  const root = await mount(checkbox(true))
  const control = root.findByType(input as never)
  const uncheck = () => control.props.onInputChange({ nativeEvent: { value: 'false' } })
  expect(control.props.configuration).toMatchObject({ disabled: true, value: 'true' })
  await act(async () => uncheck())
  expect(change).not.toHaveBeenCalled()
  await act(async () => tree!.update(scene(checkbox(false))))
  expect(control.props.configuration).toMatchObject({ disabled: false, value: 'true' })
  await act(async () => uncheck())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
})

test.each(['simple', 'compound', 'default', 'other platform', 'custom'] as const)(
  '%s tooltip keeps the uncontrolled switch value while help is unavailable',
  async (kind) => {
    const changed = vi.fn()
    const other = android ? 'ios' : 'android'
    const popup = kind !== 'other platform' && kind !== 'custom'
    const help = (label: ReactNode, disabled = false) => {
      const trigger = <Switch testID="reminders" onCheckedChange={changed} />
      if (kind === 'compound') {
        return (
          <Tooltip native>
            <Tooltip.Trigger>{trigger}</Tooltip.Trigger>
            <Tooltip.Content>{label}</Tooltip.Content>
          </Tooltip>
        )
      }
      return (
        <TooltipSimple
          native={
            kind === 'default' ? undefined : kind === 'other platform' ? other : true
          }
          delay={kind === 'custom' ? 200 : undefined}
          label={label}
          disabled={disabled}
        >
          {trigger}
        </TooltipSimple>
      )
    }
    const root = await mount(help('Send reminders'))
    const control = () =>
      root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'reminders'
      )
    const original = control()
    await act(async () => {
      original.props.onResponderGrant(pressEvent())
      original.props.onResponderRelease(pressEvent())
    })
    expect(original.props.accessibilityState.checked).toBe(true)
    const check = async (label: ReactNode, hint?: string, disabled = false) => {
      await act(async () => tree!.update(scene(help(label, disabled))))
      expect(control().props.accessibilityState.checked).toBe(true)
      expect(control() === original).toBe(true)
      expect(control().props.accessibilityHint).toBe(hint)
      const hosts = root.findAllByType(tooltip as never)
      expect(hosts.map((host) => host.props.text)).toEqual(popup ? [hint ?? ''] : [])
    }
    await check('')
    await check('Keep alerts on', 'Keep alerts on')
    if (kind !== 'compound') await check('Keep alerts on', undefined, true)
    await check(0, '0')
    await check(null)
    await check(false)
    await check(<Text>More information</Text>, 'More information')
    await check(<Text>{''}</Text>)
    await check('Send reminders', 'Send reminders')
    expect(changed).toHaveBeenCalledExactlyOnceWith(true)
  }
)

test('a native tooltip keeps the same trigger while its stacking override changes', async () => {
  const hint = (zIndex?: number) => (
    <Tooltip native zIndex={zIndex}>
      <Tooltip.Trigger>
        <View testID="draft" />
      </Tooltip.Trigger>
      <Tooltip.Content>More details</Tooltip.Content>
    </Tooltip>
  )
  const root = await mount(hint())
  const draft = root.findByProps({ testID: 'draft' })
  expect(root.findByType(tooltip as never).props.text).toBe('More details')
  await act(async () => tree!.update(scene(hint(100))))
  expect(root.findByProps({ testID: 'draft' }) === draft).toBe(true)
  expect(draft.props.accessibilityHint).toBe('More details')
  expect(root.findByType(tooltip as never).props.text).toBe('')
  await act(async () => tree!.update(scene(hint())))
  expect(root.findByProps({ testID: 'draft' }) === draft).toBe(true)
  expect(root.findByType(tooltip as never).props.text).toBe('More details')
})

test.each([false, true])(
  'native radio item preserves focus and keyboard handlers, system=%s',
  async (native) => {
    const onFocus = vi.fn(),
      onKeyDown = vi.fn()
    const root = await mount(
      <RadioGroup native={native}>
        <RadioGroup.Item
          testID="option"
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          value="first"
        />
      </RadioGroup>
    )
    const host = native
      ? root.findByType(input as never)
      : root.find(
          (node) => typeof node.type === 'string' && node.props.testID === 'option'
        )
    await act(async () => host.props.onFocus?.({ nativeEvent: {} }))
    expect(onFocus).toHaveBeenCalledOnce()
    if (android) {
      await act(async () => host.props.onKeyDown?.({ nativeEvent: { key: 'Enter' } }))
      expect(onKeyDown).toHaveBeenCalledOnce()
    }
  }
)
