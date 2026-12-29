import { cleanup, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Empty } from '@thestralui/private-ui/empty'
import { afterEach, expect, test } from 'vitest'

afterEach(cleanup)

test('Android empty states keep the Material heading and body scale', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)} defaultTheme="dark">
      <Empty size="lg" testID="group">
        <Empty.Title testID="heading">No saved trails</Empty.Title>
        <Empty.Description testID="caption">Save one for later.</Empty.Description>
      </Empty>
    </ThestralUIProvider>
  )
  const style = (id: string) =>
    Object.assign({}, ...[app.getByTestId(id).props.style].flat(Infinity))
  expect(style('group').gap).toBe(8)
  expect(style('heading')).toMatchObject({
    fontSize: 22,
    fontWeight: 500,
    lineHeight: 28,
  })
  expect(style('caption')).toMatchObject({ fontSize: 16, lineHeight: 24 })
})
