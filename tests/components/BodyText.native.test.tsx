import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  ThestralUIProvider,
  hooks,
  getNativeCapabilities,
  _withStableStyle,
  Theme,
} from 'thestralui/styling'
import {
  Anchor,
  Label,
  Surface,
  ScrollView,
  Text,
  ThestralUIProvider as Provider,
} from 'thestralui'
import { View } from 'react-native'
import { expect, test, vi } from 'vitest'

const android = vi.hoisted(() => {
  const os = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  require('react-native').Platform.OS = os
  return os === 'android'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
}))

test('plain labels use system type and text keeps app-supplied metrics', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)}>
      <Label testID="label">Trip title</Label>
      <Text testID="body">Central Station</Text>
      <Text testID="custom" fontSize={21} color="#123456">
        Name
      </Text>
      <Label testID="linked" htmlFor="city">
        City
      </Label>
    </ThestralUIProvider>
  )
  const style = (id: string) =>
    Object.assign({}, ...[app.getByTestId(id).props.style].flat(Infinity))
  expect(style('label').fontSize).toBe(android ? 14 : 17)
  expect(style('body').color).toBeTruthy()
  expect(style('label').minHeight).toBeUndefined()
  expect(style('linked').minHeight).toBe(android ? 48 : 44)
  expect(style('custom')).toMatchObject({ fontSize: 21, color: '#123456' })
})

test('plain platform labels preserve authored text, inline spans and accessible links', () => {
  const modules = getNativeCapabilities().modules
  const controls = android ? modules.ThestralMaterialControls : modules.ThestralComponents
  const previous = {
    plainLabels: controls.plainLabels,
    systemColors: controls.systemColors,
  }
  Object.assign(controls, {
    plainLabels: true,
    systemColors: () => ({
      systemSecondaryLabel: '#49454f',
      systemLabel: '#1d1b20',
      systemSurface: '#fef7ff',
    }),
  })
  const labelHost = android ? 'MaterialLabelView' : 'SystemLabelView'
  const compiled = (theme: any) => [{}, { color: theme.color.get() }]
  const { Text: NativeText, TextAncestor } = hooks.getBaseViews!()
  const Extracted = _withStableStyle(NativeText, compiled, true)
  const Painted = _withStableStyle(
    NativeText,
    (theme) => [{}, { backgroundColor: theme.color.get(), color: '#abcdef' }],
    true
  )
  const Explicit = _withStableStyle(
    NativeText,
    () => [{ color: '#123456', fontSize: 25 }],
    true
  )
  try {
    const app = render(
      <Provider config={createThestralUI(defaultConfig)} defaultTheme="light">
        <Label testID="label">Account</Label>
        <Text testID="body">Departure</Text>
        <Extracted testID="compiled">Platform {7}</Extracted>
        <TextAncestor value>
          <Text testID="inline">Arrivals</Text>
          <Extracted testID="inline-compiled">Departures</Extracted>
        </TextAncestor>
        <Explicit testID="override">Time</Explicit>
        <Painted testID="painted">Notice</Painted>
        <Theme name="level2">
          <Extracted testID="themed-compiled">Settings</Extracted>
          <Text testID="themed">Group</Text>
        </Theme>
        <ScrollView>
          <View testID="row">
            <Extracted>Task {2}</Extracted>
          </View>
          <View testID="custom-row" collapsable>
            <Text>Task 3</Text>
          </View>
          <View testID="other-row">
            <View />
          </View>
        </ScrollView>
        <Text testID="rich">
          Before <Text fontWeight="600">noon</Text>
        </Text>
        <Text fontSize={19} color="#123456" testID="custom">
          Name
        </Text>
        <Anchor href="https://example.org/terms" testID="link">
          Terms
        </Anchor>
        <Surface native filled testID="surface-frame">
          <Text testID="surface">Location</Text>
        </Surface>
      </Provider>
    )
    const host = (id: string) => app.getByTestId(id)
    for (const id of ['label', 'body', 'compiled', 'surface']) {
      expect(host(id).type, id).toBe(labelHost)
      expect(host(id).props.configuration.accessible).toBe(true)
    }
    expect(host('compiled').props.configuration.text).toBe('Platform 7')
    expect(host('surface').props.configuration.typography).toBe(
      android ? 'bodyLarge' : 'body'
    )
    if (android) expect(host('surface-frame').props.collapsable).toBe(false)
    for (const id of ['inline', 'inline-compiled']) {
      expect(host(id).type, id).toBe('Text')
      const style = Object.assign({}, ...[host(id).props.style].flat(Infinity))
      expect(style.color, id).toBeUndefined()
      expect(style.fontSize, id).toBeUndefined()
    }
    expect(host('row').props.collapsable).toBe(false)
    expect(host('custom-row').props.collapsable).toBe(true)
    expect(host('other-row').props.collapsable).toBeUndefined()
    const painted = Object.assign({}, ...[host('painted').props.style].flat(Infinity))
    expect(painted.color).toBe('#abcdef')
    expect(painted.backgroundColor).not.toBe('#49454f')
    for (const id of [
      'rich',
      'override',
      'custom',
      'themed',
      'themed-compiled',
      'painted',
    ])
      expect(host(id).type).toBe('Text')
    for (const id of ['override', 'custom']) {
      const style = Object.assign({}, ...[host(id).props.style].flat(Infinity))
      expect(style).toMatchObject({
        color: '#123456',
        fontSize: id === 'override' ? 25 : 19,
      })
    }
    expect(host('link').props.accessibilityLabel).toBe('Terms')
    expect(host('link').props.hitSlop).toBe(android ? 14 : 12)
    app.unmount()
  } finally {
    Object.assign(controls, previous)
  }
})

test('a filled native surface keeps the same child when its level changes', () => {
  const controls = getNativeCapabilities().modules.ThestralMaterialControls
  const previous = controls?.systemColors
  if (android) {
    controls.systemColors = () => ({
      ...previous?.(false),
      systemSurface: '#fef7ff',
      systemLabel: '#1d1b20',
    })
  }
  const config = createThestralUI(defaultConfig)
  const scene = (level: 1 | 2) => (
    <Provider config={config}>
      <Surface native filled level={level}>
        <View testID="editor" />
      </Surface>
    </Provider>
  )
  try {
    const app = render(scene(1))
    const editor = app.getByTestId('editor')
    app.rerender(scene(2))
    expect(app.getByTestId('editor')).toBe(editor)
    app.rerender(scene(1))
    expect(app.getByTestId('editor')).toBe(editor)
    app.unmount()
  } finally {
    if (android) controls.systemColors = previous
  }
})
