import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))
test.each([false, true])(
  'Material autoFocus is a mount request, initially %s',
  (initial) => {
    const scene = (autoFocus: boolean, key = 'field') => (
      <ThestralUIProvider config={config}>
        <Input native key={key} autoFocus={autoFocus} />
      </ThestralUIProvider>
    )
    const page = render(scene(initial))
    const field = () => page.UNSAFE_root.findByType('MaterialTextFieldView' as never)
    const original = field()
    expect(original.props.configuration.autoFocus).toBe(initial)
    page.rerender(scene(false))
    const afterDrop = field().props.configuration.autoFocus
    page.rerender(scene(true))
    expect(field()).toBe(original)
    expect(!afterDrop && field().props.configuration.autoFocus).toBe(false)
    page.rerender(scene(true, 'new'))
    expect(field()).not.toBe(original)
    expect(field().props.configuration.autoFocus).toBe(true)
  }
)
