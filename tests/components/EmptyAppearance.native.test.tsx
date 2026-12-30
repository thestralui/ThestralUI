import { cleanup, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { Text, ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Empty } from '@thestralui/private-ui/empty'
import { SystemSymbol } from 'thestralui/glass/native'
import { afterEach, expect, test } from 'vitest'

afterEach(cleanup)

test('iOS uses a prominent title and secondary caption and symbol without overriding authored colors', () => {
  const app = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)} defaultTheme="light">
      <Empty size="lg" testID="group">
        <Empty.Icon testID="image">
          <SystemSymbol testID="symbol" name="backpack" size={56} />
        </Empty.Icon>
        <Empty.Title testID="heading">No saved trails</Empty.Title>
        <Empty.Description testID="caption">Save one for later.</Empty.Description>
        <Empty.Actions testID="actions">
          <Text>Save</Text>
        </Empty.Actions>
      </Empty>
      <Empty>
        <Empty.Icon>
          <SystemSymbol testID="custom" name="envelope" size={32} color="#123456" />
        </Empty.Icon>
        <Empty.Description testID="detail" color="#123456">
          Try again
        </Empty.Description>
      </Empty>
    </ThestralUIProvider>
  )
  const host = (id: string) => app.getByTestId(id, { includeHiddenElements: true })
  const style = (id: string) =>
    Object.assign({}, ...[host(id).props.style].flat(Infinity))
  const { PlatformColor } = require('react-native')
  expect(style('heading')).toMatchObject({
    color: PlatformColor('labelColor'),
    fontSize: 22,
    fontWeight: 700,
    lineHeight: 28,
  })
  expect(style('caption')).toMatchObject({
    color: PlatformColor('secondaryLabelColor'),
    fontSize: 15,
    lineHeight: 20,
  })
  expect(host('symbol').props).toMatchObject({
    ink: PlatformColor('secondaryLabelColor'),
    pointSize: 56,
  })
  expect(host('custom').props).toMatchObject({ ink: '#123456', pointSize: 32 })
  expect(style('detail').color).toBe('#123456')
  expect(style('group').gap).toBe(4)
  expect(style('image').marginBottom).toBeGreaterThan(style('group').gap)
  expect(style('actions').marginTop).toBe(4)
})
