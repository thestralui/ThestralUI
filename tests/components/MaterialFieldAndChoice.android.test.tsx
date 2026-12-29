import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { DirectionProvider } from 'thestralui/hooks'
import { expect, test, vi } from 'vitest'
import { SystemPicker } from '@thestralui/ui/components/forms/select/system-picker.native'
import { SystemTextField } from '@thestralui/ui/components/forms/input/system-text-field.native'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('Android field IDs belong only to each editor configuration, including after replacement', () => {
  const scene = (id?: string) => (
    <ThestralUIProvider config={config}>
      <Input native testID={id} />
      <SystemTextField label="Name" testID={id} value="" onValueChange={vi.fn()} />
    </ThestralUIProvider>
  )
  const page = render(scene('first'))
  for (const id of ['first', 'second', undefined]) {
    page.rerender(scene(id))
    const fields = page.UNSAFE_root.findAllByType('MaterialTextFieldView' as never)
    expect(fields).toHaveLength(2)
    for (const field of fields) {
      expect(field.props.configuration.testID).toBe(id)
      expect(field.props.testID).toBeUndefined()
    }
  }
})

test('a Material picker dialog follows its direction provider and explicit overrides', () => {
  const scene = (direction?: 'ltr' | 'rtl') => (
    <ThestralUIProvider config={config}>
      <DirectionProvider dir="rtl">
        <SystemPicker
          presentation="menu"
          label="Order"
          options={[{ label: 'First', value: 'a' }]}
          value="a"
          onValueChange={vi.fn()}
          direction={direction}
        />
      </DirectionProvider>
    </ThestralUIProvider>
  )
  const page = render(scene())
  const picker = () => page.UNSAFE_root.findByType('MaterialInputView' as never)
  expect(picker().props.configuration.direction).toBe('rtl')
  page.rerender(scene('ltr'))
  expect(picker().props.configuration.direction).toBe('ltr')
})
