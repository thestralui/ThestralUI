import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Spacer } from '@thestralui/ui/components/layout/spacer/index'
import { View } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a child control inside Spacer can receive touches while empty gaps stay transparent', () => {
  const page = mount(
    <>
      <Spacer testID="empty" />
      <Spacer testID="owner">
        <View onPress={() => {}} />
      </Spacer>
    </>
  )
  const events = (id: string) =>
    page.getByTestId(id).props.pointerEvents ??
    page.getByTestId(id).props.style.pointerEvents
  expect(events('empty')).toBe('none')
  expect(events('owner')).toBe('box-none')
})
