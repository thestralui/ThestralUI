import { render } from '@testing-library/react-native'
import { Badge } from '@thestralui/badge'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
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
