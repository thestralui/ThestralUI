import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { XGroup, useGroupItem } from '@thestralui/ui/components/layout/group/index'
import { DirectionProvider } from 'thestralui/hooks'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function HookItem({ id }: { id: string }) {
  return <View testID={id} borderWidth={1} borderRadius={8} {...useGroupItem({})} />
}

test.each(['row', 'row-reverse'] as const)(
  'an RTL group inside an LTR root keeps the outside edges of a %s',
  (axis) => {
    const page = render(
      <ThestralUIProvider config={config}>
        <XGroup direction="rtl" flexDirection={axis}>
          {['a', 'b'].map((id) => (
            <XGroup.Item key={id}>
              <View testID={id} borderWidth={1} borderRadius={8} />
            </XGroup.Item>
          ))}
        </XGroup>
      </ThestralUIProvider>
    )
    const style = (id: string) => StyleSheet.flatten(page.getByTestId(id).props.style)
    expect(style(axis === 'row' ? 'a' : 'b')).toMatchObject({
      borderTopLeftRadius: 0,
      borderTopRightRadius: 8,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 8,
      borderRightWidth: 1,
    })
    expect(style(axis === 'row' ? 'b' : 'a')).toMatchObject({
      borderTopRightRadius: 0,
      borderTopLeftRadius: 8,
      borderBottomRightRadius: 0,
      borderBottomLeftRadius: 8,
      borderRightWidth: 0,
      borderLeftWidth: 1,
    })
  }
)

test('hook items follow their direction provider and an explicit LTR override', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <DirectionProvider dir="rtl">
        <XGroup testID="inherited">
          <HookItem id="a" />
          <HookItem id="b" />
        </XGroup>
        <XGroup direction="ltr">
          <HookItem id="c" />
          <HookItem id="d" />
        </XGroup>
      </DirectionProvider>
    </ThestralUIProvider>
  )
  const style = (id: string) => StyleSheet.flatten(page.getByTestId(id).props.style)
  expect(style('inherited').direction).toBe('rtl')
  expect(style('b')).toMatchObject({ borderRightWidth: 0, borderTopRightRadius: 0 })
  expect(style('d')).toMatchObject({ borderLeftWidth: 0, borderTopLeftRadius: 0 })
})
