import { render } from '@testing-library/react-native'
import { Badge } from '@thestralui/private-ui/badge'
import { defaultConfig } from 'thestralui/presets/v6'
import {
  createThestralUI,
  getNativeCapabilities,
  ThestralUIProvider,
} from 'thestralui/styling'
import { ListItem } from 'thestralui'
import { expect, test } from 'vitest'

test('a dark count pairs a compact Material error surface with on-error ink', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)} defaultTheme="dark">
      <Badge testID="count" count={3} />
    </ThestralUIProvider>
  )
  const badge = app.getByTestId('count')
  const label = badge.findByType('Text' as never)
  expect(Object.assign({}, ...[badge.props.style].flat(Infinity))).toMatchObject({
    minHeight: 16,
    minWidth: 16,
    backgroundColor: '#f2b8b5',
  })
  expect(Object.assign({}, ...[label.props.style].flat(Infinity))).toMatchObject({
    color: '#601410',
    fontSize: 11,
    letterSpacing: 0.5,
    lineHeight: 16,
  })
})

test('a trailing Material count keeps its circular error surface and label', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)} defaultTheme="light">
      <ListItem title="Saved" iconAfter={<Badge testID="count" count={3} />} />
    </ThestralUIProvider>
  )
  const badge = app.getByTestId('count')
  expect(Object.assign({}, ...[badge.props.style].flat(Infinity))).toMatchObject({
    minHeight: 16,
    minWidth: 16,
    backgroundColor: '#b3261e',
  })
  const label = badge.findByType('Text' as never)
  expect(Object.assign({}, ...[label.props.style].flat(Infinity))).toMatchObject({
    color: '#ffffff',
    fontSize: 11,
    letterSpacing: 0.5,
    fontWeight: 500,
    lineHeight: 16,
  })
})

test('native count labels preserve the full count and opt out for authored appearance', () => {
  const controls = getNativeCapabilities().modules.ThestralMaterialControls
  const previous = controls.plainLabels
  controls.plainLabels = true
  try {
    const app = render(
      <ThestralUIProvider config={createThestralUI(defaultConfig)} defaultTheme="light">
        <Badge testID="overflow" count={155} overflowLabel="Many" />
        <Badge testID="custom" count={34} backgroundColor="#345678" color="#abcdef" />
        <ListItem
          title="Custom"
          iconAfter={<Badge testID="rowColor" count={3} color="#aabbcc" />}
        />
        <ListItem title="Default" iconAfter={<Badge testID="rowDefault" count={3} />} />
        <Badge testID="large" count={7} size="large" />
        <Badge testID="placed" count={8} placement="top-end" />
      </ThestralUIProvider>
    )
    const root = app.getByTestId('overflow')
    expect(root.props.accessibilityLabel).toBe('155')
    expect(
      root.findByType('MaterialLabelView' as never).props.configuration
    ).toMatchObject({
      text: 'Many',
      typography: 'badge',
      accessible: false,
    })
    const style = (node: { props: { style?: unknown } }) =>
      Object.assign({}, ...[node.props.style].flat(Infinity))
    const label = (id: string) => app.getByTestId(id).findByType('Text' as never)
    expect(style(app.getByTestId('custom')).backgroundColor).toBe('#345678')
    expect(style(label('custom')).color).toBe('#abcdef')
    expect(style(label('rowColor')).color).toBe('#aabbcc')
    expect(
      app.getByTestId('rowDefault').findByType('MaterialLabelView' as never).props
        .configuration.text
    ).toBe('3')
    expect(style(label('large')).fontSize).toBe(13)
    expect(style(app.getByTestId('placed'))).toMatchObject({
      position: 'absolute',
      end: 0,
    })
    expect(label('placed').children).toEqual(['8'])
    app.unmount()
  } finally {
    controls.plainLabels = previous
  }
})
