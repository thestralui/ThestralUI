import { render } from '@testing-library/react-native'
import { Badge } from '@thestralui/badge'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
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
    lineHeight: 16,
  })
})
