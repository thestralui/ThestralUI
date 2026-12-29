import './SystemControlEvents.native.test'
import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a narrow Material switch keeps its native host as its identifier and label change', () => {
  const scene = (id: string) => (
    <ThestralUIProvider config={config}>
      <Switch native id={id} testID={id} aria-label={id} width={28} />
    </ThestralUIProvider>
  )
  const app = render(scene('before'))
  const host = () => app.UNSAFE_root.findByType('MaterialInputView' as never)
  const first = host()
  app.rerender(scene('after'))
  expect(host()).toBe(first)
  expect(host().props.configuration).toMatchObject({ testID: 'after', label: 'after' })
  expect(Object.assign({}, ...host().props.style.flat(Infinity)).width).toBe(28)
})
