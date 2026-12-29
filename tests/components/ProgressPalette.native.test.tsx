import { render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Progress, Text, XStack, YStack } from 'thestralui'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)

test.each(['light', 'dark'])(
  'the default drawn fill contrasts with the %s track',
  (theme) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <Progress testID="track" value={50}>
          <Progress.Indicator testID="fill" />
        </Progress>
      </ThestralUIProvider>
    )
    const color = (id: string) =>
      Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
        .backgroundColor
    expect(color('fill')).toBeTruthy()
    expect(color('fill')).not.toEqual(color('track'))
  }
)

test('drawn progress can shrink beside a label and stretch inside column margins', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <YStack testID="column" alignItems="center" width={160} height={60}>
        <Progress testID="full" value={20} />
        <Progress testID="track" value={20} marginHorizontal={10} />
      </YStack>
    </ThestralUIProvider>
  )
  const full = StyleSheet.flatten(view.getByTestId('full').props.style)
  expect(full).toMatchObject({ width: '100%', height: 9, flexShrink: 1 })
  const style = StyleSheet.flatten(view.getByTestId('track').props.style)
  expect(style.flexShrink).toBe(1)
  expect(style.width).toBeUndefined()
  expect(style.alignSelf).toBe('stretch')
  expect(style).toMatchObject({
    height: 9,
    maxHeight: 9,
    marginLeft: 10,
    marginRight: 10,
  })
})

test.each(['ltr', 'rtl'] as const)(
  'the %s track centers with its label and fills the remaining width',
  (direction) => {
    const view = render(
      <ThestralUIProvider config={config}>
        <XStack
          testID="row"
          direction={direction}
          alignItems="center"
          height={44}
          gap={10}
        >
          <Text>Seats reserved</Text>
          <Progress testID="track" native={false} value={65} height={10}>
            <Progress.Indicator />
          </Progress>
        </XStack>
      </ThestralUIProvider>
    )
    const row = StyleSheet.flatten(view.getByTestId('row').props.style)
    const track = StyleSheet.flatten(view.getByTestId('track').props.style)
    expect(track.alignSelf ?? row.alignItems).toBe('center')
    expect(track).toMatchObject({ flexGrow: 1, flexShrink: 1, height: 10, maxHeight: 10 })
    expect(track.width).toBe('100%')
  }
)

test('the padded track leaves eight points for its fill inside a twenty-point height', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <YStack height={50}>
        <Progress
          testID="track"
          native={false}
          value={50}
          height={20}
          padding={4}
          borderWidth={2}
          width="100%"
        >
          <Progress.Indicator />
        </Progress>
      </YStack>
    </ThestralUIProvider>
  )
  const track = StyleSheet.flatten(view.getByTestId('track').props.style)
  const contentHeight = Math.max(
    0,
    Math.min(track.height, track.maxHeight ?? Infinity) -
      track.paddingTop -
      track.paddingBottom -
      track.borderTopWidth -
      track.borderBottomWidth
  )
  expect(contentHeight).toBe(8)
  expect(track).toMatchObject({ width: '100%', flexGrow: 0 })
})

test('a styled track keeps fractional dimensions and respects explicit limits', () => {
  const view = render(
    <ThestralUIProvider config={config}>
      <Progress
        testID="fractional"
        value={40}
        style={[{ height: 12 }, { height: 17.5 }]}
      />
      <Progress
        testID="constrained"
        value={40}
        height={30}
        maxHeight={18}
        width={80}
        alignSelf="flex-end"
      />
    </ThestralUIProvider>
  )
  expect(StyleSheet.flatten(view.getByTestId('fractional').props.style)).toMatchObject({
    height: 17.5,
    maxHeight: 17.5,
  })
  expect(StyleSheet.flatten(view.getByTestId('constrained').props.style)).toMatchObject({
    height: 30,
    maxHeight: 18,
    width: 80,
    flexGrow: 0,
    alignSelf: 'flex-end',
  })
})
