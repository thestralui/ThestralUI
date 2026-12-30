import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View, styled } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import { StyleSheet } from 'react-native'
import { facets } from '@thestralui/ui/components/surfaces/surface/facets.skin'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const Panel = styled(View, { variants: facets })
test('a conditional false can turn off a default facet', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Panel testID="base" outlined={{ default: true, disabled: false }} />
      <Panel testID="panel" outlined={{ default: true, disabled: false }} disabled />
    </ThestralUIProvider>
  )
  const border = (id: string) => {
    const style = StyleSheet.flatten(screen.getByTestId(id).props.style)
    return style?.borderWidth ?? style?.borderTopWidth
  }
  expect(border('base')).toBe(1)
  expect(border('panel')).toBeUndefined()
})
test('five authored conditions leave room for interactive feedback', () => {
  const clause = { 'sm:md:lg:xl:xxl': true }
  expect(() =>
    render(
      <ThestralUIProvider config={config}>
        <Panel testID="panel" interactive={clause} />
      </ThestralUIProvider>
    )
  ).not.toThrow()
})
