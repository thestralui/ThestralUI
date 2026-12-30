import { act, fireEvent, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, style, ThestralUIProvider, View } from 'thestralui/styling'
import { Dimensions, PixelRatio, StyleSheet } from 'react-native'
import { afterEach, expect, test, vi } from 'vitest'
const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  media: { ...base.media, narrow: { maxWidth: 350 } },
})
afterEach(() => vi.restoreAllMocks())
const piece = style({ width: '50cqw' })
function show(child: React.ReactNode) {
  const screen = render(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)
  const host = (id: string) => screen.getByTestId(id)
  return {
    screen,
    read: (id: string) => StyleSheet.flatten(host(id).props.style),
    layout: (id: string, width: number) =>
      fireEvent(host(id), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width, height: 100 } },
      }),
  }
}
test('a reused style tracks each container independently', () => {
  const { read, layout } = show(
    <>
      <View testID="a" container>
        <View testID="first" style={piece} />
      </View>
      <View testID="b" container>
        <View testID="second" style={piece} />
      </View>
    </>
  )
  layout('a', 200)
  layout('b', 480)
  expect([read('first').width, read('second').width]).toEqual([100, 240])
  layout('a', 300)
  expect(read('first').width).toBe(150)
})
test('only dynamic lengths follow window and font-scale changes and unsubscribe', async () => {
  let window = { width: 400, height: 800, scale: 2, fontScale: 1 }
  const subscribers = new Set<() => void>()
  vi.spyOn(Dimensions, 'get').mockImplementation(() => window)
  vi.spyOn(PixelRatio, 'getFontScale').mockImplementation(() => window.fontScale)
  vi.spyOn(Dimensions, 'addEventListener').mockImplementation((_event, listener) => {
    const invoke = () => listener({ window, screen: window })
    subscribers.add(invoke)
    return {
      remove() {
        subscribers.delete(invoke)
      },
    }
  })
  const { screen, read } = show(
    <View width="50vw" height="calc(25vh + 2px)" marginTop="1rem" testID="dynamic" />
  )
  expect(read('dynamic')).toMatchObject({ width: 200, height: 202, marginTop: 16 })
  window = { ...window, width: 800, height: 400 }
  await act(async () => {
    for (const invoke of subscribers) invoke()
  })
  expect(read('dynamic')).toMatchObject({ width: 400, height: 102, marginTop: 16 })
  window = { ...window, fontScale: 1.25 }
  await act(async () => {
    for (const invoke of subscribers) invoke()
  })
  expect(read('dynamic')).toMatchObject({ width: 400, height: 102, marginTop: 20 })
  screen.unmount()
  expect(subscribers.size).toBe(0)
})
