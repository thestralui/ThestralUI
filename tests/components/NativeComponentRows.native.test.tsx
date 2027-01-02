import { AvatarGroup } from 'thestralui/avatar-group'
import { SystemTextField } from 'thestralui/glass/native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { DirectionProvider } from 'thestralui/hooks'
import { Form, useFormContext } from 'thestralui/form'
import { useLayoutEffect } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import {
  Card,
  Field,
  Input,
  ListItem,
  Progress,
  Separator,
  Surface,
  Tabs,
  ThestralUIProvider,
  View,
  createThestralUI,
} from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const { I18nManager } = vi.hoisted(() => {
  const rn = require('react-native')
  rn.Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  rn.I18nManager ??= { isRTL: false }
  return rn
})
// Keep the ES module used for drawn layout in sync with the native host mock.
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = getNativeCapabilities().platform === 'android'
const row = android ? 'MaterialListItemView' : 'SystemListItemView'
const progress = android ? 'MaterialProgressView' : 'SystemProgressView'
const field = android ? 'MaterialTextFieldView' : 'SystemInputView'
let tree: ReactTestRenderer | undefined
async function mount(children: React.ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="dark">
        {children}
      </ThestralUIProvider>
    )
  })
  return tree!.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.restoreAllMocks()
})

test('omitted and platform-excluded native props preserve drawn content', async () => {
  const other = android ? 'ios' : 'android'
  const root = await mount(
    <>
      <Progress value={50} testID="bar">
        <Progress.Indicator />
      </Progress>
      <ListItem title="Inbox" testID="row" />
      <Separator testID="separator" />
      <Card testID="card">
        <View testID="child" />
      </Card>
      <Input testID="input" />
      <ListItem native={other} title="Archive" />
      <Progress native={[other]} />
      <Card native={other} />
      <Separator native={other} />
      <Input native={other} />
    </>
  )
  for (const host of [progress, row, field, 'MaterialCardHost', 'MaterialDividerView'])
    expect(root.findAllByType(host as never)).toHaveLength(0)
  for (const testID of ['bar', 'row', 'separator', 'card', 'child', 'input'])
    expect(
      root.findAll((n) => typeof n.type === 'string' && n.props.testID === testID)
    ).toHaveLength(1)
})

test('the thin native progress track exposes its label without laying out visible text', async () => {
  const root = await mount(
    <Progress native aria-label="Save" value={50}>
      <Progress.Indicator backgroundColor="color" />
    </Progress>
  )
  const control = root.findByType(progress as never)
  expect(control.props.configuration).toMatchObject({ label: 'Save', value: 0.5 })
  expect(control.props.tint).toBeDefined()
  expect(control.children).toHaveLength(0)
  expect(root.findAllByType('GaugeTrackView' as never)).toHaveLength(0)
})

test('Progress preserves fractions, theme colors, custom spoken values and indeterminate state', async () => {
  const root = await mount(
    <>
      <Progress
        native="mobile"
        value={1.25}
        max={5}
        tintColor="#ff0000"
        trackColor="#abcdef"
        getValueLabel={(v) => (v === 1.25 ? 'A quarter' : 'Wrong fraction')}
      />
      <Progress native value={null} />
      <Progress native value={0}>
        <Progress.Indicator />
      </Progress>
    </>
  )
  const bars = root.findAllByType(progress as never)
  expect(bars.map((b) => b.props.configuration)).toMatchObject([
    { value: 0.25, valueLabel: 'A quarter', indeterminate: false, dark: true },
    { value: null, indeterminate: true },
    { value: 0, indeterminate: false },
  ])
  expect(bars[0].props.tint).toBeDefined()
  expect(bars[0].props.track).toBeDefined()
})

function flattenStyle(style: unknown): Record<string, unknown> {
  return Array.isArray(style)
    ? Object.assign({}, ...style.map(flattenStyle))
    : (style as Record<string, unknown>) || {}
}

test('native controls lay out the inset content inside the caller’s frame', async () => {
  const frame = {
    width: 136,
    maxWidth: 128,
    marginHorizontal: 8,
    paddingHorizontal: 4,
    flex: 2,
    flexShrink: 1,
    alignSelf: 'flex-start',
    style: { marginBottom: 5 },
  } as const
  const root = await mount(
    <View width={160}>
      <Progress native testID="bar" value={50} {...frame} />
      <ListItem native testID="row" title="Inbox" dir="rtl" {...frame} />
      <Tabs native defaultValue="a">
        <Tabs.List testID="list" {...frame}>
          <Tabs.Tab value="a">Map</Tabs.Tab>
          <Tabs.Tab value="b">List</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </View>
  )
  for (const type of [progress, row, android ? 'MaterialTabsView' : 'SystemInputView']) {
    const control = root.findByType(type as never)
    let wrapper = control.parent
    while (wrapper && typeof wrapper.type !== 'string') wrapper = wrapper.parent
    const style = flattenStyle(wrapper?.props.style)
    if (type === row) expect(control.props.configuration.direction).toBe('rtl')
    if (type === progress) expect(style.backgroundColor).toBe('transparent')
    expect(style.flexGrow ?? style.flex).toBe(2)
    expect(style).toMatchObject({
      width: 136,
      maxWidth: 128,
      marginLeft: 8,
      marginRight: 8,
      marginBottom: 5,
      paddingLeft: 4,
      paddingRight: 4,
      flexShrink: 1,
      alignSelf: 'flex-start',
    })
  }
})

test('a customized indicator retains its content on the drawn progress path', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = await mount(
    <Progress native value={60}>
      <Progress.Indicator testID="custom-fill" backgroundColor="color" />
    </Progress>
  )
  expect(root.findAllByType(progress as never)).toHaveLength(0)
  expect(root.findByProps({ testID: 'custom-fill' })).toBeDefined()
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('Progress native'))
})

test('ListItem uses a single native row with leading image, secondary text and action', async () => {
  const press = vi.fn()
  const root = await mount(
    <>
      <ListItem
        native
        title="Inbox"
        subTitle="Unread"
        systemImage="star"
        accessory="disclosure"
        onPress={press}
      />
      <ListItem native disabled checked separator={false} onPress={press}>
        Read
      </ListItem>
      <ListItem native separator title="Divided" />
    </>
  )
  const [active, disabled, divided] = root.findAllByType(row as never)
  expect(divided.props.configuration.separator).toBe(true)
  expect(active.props.configuration).toMatchObject({
    title: 'Inbox',
    subtitle: 'Unread',
    image: 'star',
    accessory: 'disclosure',
    interactive: true,
    separator: !android,
  })
  expect(disabled.props.configuration).toMatchObject({
    title: 'Read',
    disabled: true,
    checked: true,
    accessory: 'checkmark',
    separator: false,
  })
  await act(async () => active.props.onActivate({ nativeEvent: {} }))
  expect(press).toHaveBeenCalledOnce()
  expect(disabled.props.onActivate).toBeUndefined()
})

test('native horizontal separators share the available row width with siblings', async () => {
  const root = await mount(
    <View flexDirection="row" width={160}>
      <Separator native testID="before" />
      <View width={40} />
      <Separator native testID="after" />
    </View>
  )
  for (const testID of ['before', 'after']) {
    const line = root.find((n) => typeof n.type === 'string' && n.props.testID === testID)
    expect(flattenStyle(line.props.style)).toMatchObject({ width: '100%', flexShrink: 1 })
  }
})

test('native card, separator and input use the platform layout and preserve React children', async () => {
  const root = await mount(
    <>
      <Card native variant="outlined">
        <View testID="child" />
      </Card>
      <Separator native vertical testID="line" />
      <Input native label="Name" placeholder="First name" />
    </>
  )
  expect(root.findByType(field as never).props.configuration).toMatchObject({
    label: 'Name',
    placeholder: 'First name',
    floatingLabel: android ? 'Name' : undefined,
  })
  const child = root.findByProps({ testID: 'child' })
  expect(child).toBeDefined()
  if (android) {
    const card = root.findByType('MaterialCardHost' as never)
    expect(card.props.configuration.variant).toBe('outlined')
    expect(card.findByProps({ testID: 'child' })).toBe(child)
    expect(
      root.findByType('MaterialDividerView' as never).props.configuration.vertical
    ).toBe(true)
  } else {
    expect(root.findAllByType('MaterialCardHost' as never)).toHaveLength(0)
    const line = root.find((n) => typeof n.type === 'string' && n.props.testID === 'line')
    expect(JSON.stringify(line.props.style)).toContain('separatorColor')
  }
})

test('Surface delegates a complete rounded panel to the requested platform card', async () => {
  const root = await mount(
    <>
      <Surface native filled rounded elevated testID="panel" width={160} height={64}>
        <View testID="content" />
      </Surface>
      <Surface native testID="bare" />
      <Surface native filled testID="plane" backgroundColor="#123456" />
      <Surface native={android ? 'ios' : 'android'} filled rounded testID="excluded" />
      <Surface native filled rounded outlined elevated testID="custom" />
    </>
  )
  const host = (id: string) =>
    root.find((node) => typeof node.type === 'string' && node.props.testID === id)
  const panel = host('panel')
  expect(panel.findByProps({ testID: 'content' })).toBeDefined()
  expect(flattenStyle(panel.props.style)).toMatchObject({ width: 160, height: 64 })
  if (android) {
    expect(root.findAllByType('MaterialCardHost' as never)).toHaveLength(1)
    expect(panel.props.configuration).toMatchObject({ dark: true, variant: 'elevated' })
  } else {
    expect(flattenStyle(panel.props.style)).toMatchObject({
      borderCurve: 'continuous',
      shadowRadius: 6,
    })
  }
  expect(flattenStyle(host('bare').props.style).backgroundColor).toBeUndefined()
  expect(flattenStyle(host('plane').props.style).backgroundColor).toBe('#123456')
  expect(flattenStyle(host('excluded').props.style).borderCurve).toBeUndefined()
  const custom = flattenStyle(host('custom').props.style)
  expect(custom.borderWidth ?? custom.borderLeftWidth).toBe(1)
})

test('a plain field label floats once in the Material editor and stays separate on iOS', async () => {
  const submit = vi.fn()
  const change = vi.fn()
  let requestSubmit!: ReturnType<typeof useFormContext>['onSubmit']
  let state!: ReturnType<typeof Field.useFieldState>
  function ReadField() {
    const current = Field.useFieldState()
    const { onSubmit } = useFormContext()
    useLayoutEffect(() => {
      state = current
      requestSubmit = onSubmit
    }, [current, onSubmit])
    return null
  }
  const root = await mount(
    <Form onSubmit={submit}>
      <Field name="destination">
        <Field.Label>Destination</Field.Label>
        <Input native placeholder="City" onChangeText={change} />
        <ReadField />
      </Field>
    </Form>
  )
  const editor = root.findByType(field as never)
  expect(editor.props.configuration.label).toBe('Destination')
  expect(editor.props.configuration.floatingLabel).toBe(
    android ? 'Destination' : undefined
  )
  expect(editor.props.configuration.placeholder).toBe('City')
  expect(
    root.findAll((n) => typeof n.type === 'string' && n.props.children === 'Destination')
  ).toHaveLength(android ? 0 : 1)
  const { stepContext } = editor.props.configuration
  await act(async () => editor.props.onInputFocus({ nativeEvent: { stepContext } }))
  expect(state.focused).toBe(true)
  await act(async () =>
    editor.props.onInputChange({ nativeEvent: { stepContext, value: 'Oslo' } })
  )
  await act(async () => editor.props.onInputBlur({ nativeEvent: { stepContext } }))
  expect(state).toMatchObject({ focused: false, touched: true, value: 'Oslo' })
  expect(change).toHaveBeenCalledExactlyOnceWith('Oslo')
  await act(async () => {
    await requestSubmit!()
  })
  expect(submit.mock.calls[0]?.[0]).toEqual({ destination: 'Oslo' })
})

test('a horizontal iOS field uses a plain editor with its visible caption', async () => {
  const root = await mount(
    <>
      <Field flexDirection="row">
        <Field.Label>Location</Field.Label>
        <Input native placeholder="City" />
      </Field>
      <Input native placeholder="State" />
    </>
  )
  const [inline, standalone] = root.findAllByType(field as never)
  expect(inline.props.configuration.label).toBe('Location')
  expect(inline.props.configuration.inlineLabel).toBe(android ? undefined : true)
  expect(standalone.props.configuration.inlineLabel).toBeUndefined()
})

test('an explicit input label or multiple editors preserve a separate caption', async () => {
  const focus = vi.fn()
  const blur = vi.fn()
  const root = await mount(
    <>
      <Field>
        <Field.Label>Range</Field.Label>
        <Input native />
        <Input native />
      </Field>
      <Field>
        <Field.Label>Address</Field.Label>
        <Input native label="City" />
      </Field>
      <Field>
        <Input native onFocus={focus} onBlur={blur} />
      </Field>
    </>
  )
  const [first, second, explicit] = root.findAllByType(field as never)
  expect(first.props.configuration.floatingLabel).toBeUndefined()
  expect(second.props.configuration.floatingLabel).toBeUndefined()
  expect(explicit.props.configuration.floatingLabel).toBe(android ? 'City' : undefined)
  expect(explicit.props.configuration.label).toBe('City')
  const fallback = root.findByType('TextInput' as never)
  const event = { nativeEvent: { target: 42 } }
  await act(async () => fallback.props.onFocus(event))
  await act(async () => fallback.props.onBlur(event))
  expect(focus).toHaveBeenCalledExactlyOnceWith(event)
  expect(blur).toHaveBeenCalledExactlyOnceWith(event)
  for (const caption of ['Range', 'Address']) {
    expect(
      root.find((n) => typeof n.type === 'string' && n.props.children === caption)
    ).toBeDefined()
  }
})

test('the dark field uses its theme foreground on each native text host', async () => {
  const root = await mount(
    <Field name="trip">
      <Field.Label testID="title">Trip title</Field.Label>
      <Input native placeholder="Trip title" />
      <Field.Description testID="hint">Name your itinerary</Field.Description>
    </Field>
  )
  for (const id of ['title', 'hint']) {
    const host = root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    )
    const color = flattenStyle(host.props.style).color as
      | string
      | { dynamic: { dark: string } }
    expect(typeof color === 'string' ? color : color.dynamic.dark).toBe(
      config.themes.dark.color.val
    )
  }
})

test('the iOS inset-grouped section and drawn Card render the selected variant', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = await mount(
    <>
      <Card testID="drawn-filled" variant="filled" />
      <Card testID="drawn-outline" variant="outlined" />
      <Card testID="drawn-shadow" variant="elevated" />
      <Card native variant="outlined" asChild>
        <View testID="custom-card" />
      </Card>
      {!android && (
        <>
          <Card native testID="ios-filled" />
          <Card native testID="ios-outline" variant="outlined" />
          <Card native testID="ios-shadow" variant="elevated">
            <View testID="card-content" />
          </Card>
        </>
      )}
    </>
  )
  const card = (id: string) => {
    const host = root.find((n) => typeof n.type === 'string' && n.props.testID === id)
    return flattenStyle(host.props.style)
  }
  expect(card('drawn-filled').backgroundColor).toBeDefined()
  for (const id of ['drawn-outline', 'custom-card']) {
    const outlined = card(id)
    expect(outlined.borderWidth ?? outlined.borderLeftWidth).toBe(1)
  }
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('Card native'))
  expect(card('drawn-shadow').boxShadow).toBeDefined()
  if (android) return
  const shadow = root.find(
    (n) => typeof n.type === 'string' && n.props.testID === 'ios-shadow'
  )
  const fill = shadow.find(
    (n) =>
      typeof n.type === 'string' && flattenStyle(n.props.style).pointerEvents === 'none'
  )
  const underlay = flattenStyle(fill.props.style)
  expect(underlay).toMatchObject({
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  })
  expect(shadow.findByProps({ testID: 'card-content' })).toBeDefined()
  for (const style of [card('ios-filled'), card('ios-outline'), underlay]) {
    expect(JSON.stringify(style.backgroundColor)).toContain(
      'secondarySystemGroupedBackgroundColor'
    )
    expect(style).toMatchObject({ borderCurve: 'continuous', borderRadius: 10 })
  }
  expect(JSON.stringify(card('ios-outline').borderColor)).toContain('separatorColor')
  expect(card('ios-shadow')).toMatchObject({
    backgroundColor: 'transparent',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  })
})

test('custom row content stays interactive in the documented fallback', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = await mount(
    <ListItem native title="Inbox">
      <View testID="custom" />
    </ListItem>
  )
  expect(root.findAllByType(row as never)).toHaveLength(0)
  expect(root.findByProps({ testID: 'custom' })).toBeDefined()
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('ListItem native'))
})

test('unsupported native editor options keep selection and submit callbacks', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const submit = vi.fn()
  const root = await mount(
    <Input
      native
      label="Name"
      value="Ada"
      selection={{ start: 1, end: 2 }}
      onSubmitEditing={submit}
    />
  )
  const editor = root.findByType('TextInput' as never)
  expect(editor.props.selection).toEqual({ start: 1, end: 2 })
  expect(editor.props.accessibilityLabel).toBe('Name')
  editor.props.onSubmitEditing({ nativeEvent: { text: 'Ada' } })
  expect(submit).toHaveBeenCalledOnce()
  expect(warning).toHaveBeenCalledWith(expect.stringContaining('Input native'))
})

test('drawn Tabs follow the device direction and honor local and provider overrides', async () => {
  const previous = I18nManager.isRTL
  I18nManager.isRTL = true
  const list = (id: string, dir?: 'ltr' | 'rtl') => (
    <Tabs defaultValue="a" dir={dir} testID={id}>
      <Tabs.List>
        <Tabs.Tab value="a">Map</Tabs.Tab>
        <Tabs.Tab value="b">List</Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  try {
    const root = await mount(
      <>
        {list('device')}
        {list('local', 'ltr')}
        <DirectionProvider dir="ltr">
          {list('provider')}
          {list('override', 'rtl')}
        </DirectionProvider>
      </>
    )
    const direction = (id: string) => {
      const frame = root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      )
      return flattenStyle(frame.props.style).direction
    }
    expect(direction('device')).toBe('rtl')
    expect(direction('local')).toBe('ltr')
    expect(direction('provider')).toBe('ltr')
    expect(direction('override')).toBe('rtl')
  } finally {
    I18nManager.isRTL = previous
  }
})

test('native Tabs inherit the app direction unless the row has an override', async () => {
  const previous = I18nManager.isRTL
  I18nManager.isRTL = true
  const list = (dir?: 'ltr' | 'rtl') => (
    <Tabs native defaultValue="a" dir={dir} testID={dir ?? 'inherited'}>
      <Tabs.List>
        <Tabs.Tab value="a">Map</Tabs.Tab>
        <Tabs.Tab value="b">List</Tabs.Tab>
      </Tabs.List>
    </Tabs>
  )
  try {
    const root = await mount(
      <>
        {list()}
        {list('ltr')}
        {list('rtl')}
        <DirectionProvider dir="ltr">{list()}</DirectionProvider>
      </>
    )
    const controls = root.findAllByType(
      (android ? 'MaterialTabsView' : 'SystemInputView') as never
    )
    expect(controls.map((node) => node.props.configuration.direction)).toEqual([
      'rtl',
      'ltr',
      'rtl',
      'ltr',
    ])
    const [frame, scoped] = root.findAll(
      (node) => typeof node.type === 'string' && node.props.testID === 'inherited'
    )
    expect(flattenStyle(scoped.props.style).direction).toBe('ltr')
    expect(flattenStyle(frame.props.style).direction).toBeUndefined()
  } finally {
    I18nManager.isRTL = previous
  }
})

test('native progress gives its reader hint and external label to one accessible host', async () => {
  const root = await mount(
    <Progress
      native
      value={25}
      accessibilityHint="Wait for sync"
      accessibilityLabelledBy="upload"
    />
  )
  const reader = root.find(
    (node) => typeof node.type === 'string' && node.props.accessible === true
  )
  expect(reader.props.accessibilityHint).toBe('Wait for sync')
  expect(reader.props.accessibilityLabelledBy ?? reader.props['aria-labelledby']).toBe(
    'upload'
  )
  expect(reader.props.accessibilityValue?.text ?? reader.props['aria-valuetext']).toBe(
    '25%'
  )
  const hidden = reader.find(
    (node) =>
      typeof node.type === 'string' &&
      node.props.importantForAccessibility === 'no-hide-descendants' &&
      node.props.accessibilityElementsHidden
  )
  expect(hidden.findByType(progress as never)).toBeTruthy()
})

test('hidden native progress suppresses its inner reader on both platforms', async () => {
  const root = await mount(<Progress native value={25} aria-hidden />)
  const hidden = root.find(
    (node) =>
      typeof node.type === 'string' &&
      node.props.importantForAccessibility === 'no-hide-descendants' &&
      node.props.accessibilityElementsHidden
  )
  expect(hidden.findByType(progress as never)).toBeTruthy()
})

test('iOS search decoration reaches the system editor through both field APIs', async () => {
  const root = await mount(
    <>
      <Input native type="search" placeholder="Find trips" />
      <SystemTextField
        type="search"
        label="Search"
        value="Paris"
        onValueChange={vi.fn()}
      />
      <Input native placeholder="Name" />
    </>
  )
  const fields = root
    .findAllByType(field as never)
    .map((node) => node.props.configuration)
  expect(fields).toHaveLength(3)
  expect(fields[0].placeholder).toBe('Find trips')
  expect(fields[0].type).toBe(android ? undefined : 'search')
  expect(fields[1]).toMatchObject({ type: 'search', label: 'Search', value: 'Paris' })
  expect(fields[2].type).toBeUndefined()
})

test('an RTL avatar stack keeps the plus before the hidden member count in both looks', async () => {
  const people = ['Lee', 'Sam', 'Mo'].map((name) => ({ id: name, name, initials: name }))
  const root = await mount(
    <DirectionProvider dir="rtl">
      <AvatarGroup people={people} showAll={vi.fn()} limit={1} native />
      <AvatarGroup people={people} showAll={vi.fn()} limit={1} native={false} />
    </DirectionProvider>
  )
  const labels = root.findAll(
    (node) => typeof node.type === 'string' && node.children.includes('+2')
  )
  expect(labels).toHaveLength(2)
  for (const label of labels) {
    let owner: typeof label | null = label
    while (owner && !flattenStyle(owner.props.style).direction) owner = owner.parent
    expect(flattenStyle(owner?.props.style).direction).toBe('ltr')
  }
})
