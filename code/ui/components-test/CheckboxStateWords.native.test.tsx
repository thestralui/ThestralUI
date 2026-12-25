import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { Checkbox } from '@thestralui/checkbox'
import { createThestralUI, MessageProvider, ThestralUIProvider } from '@thestralui/core'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('a system checkbox reports a localized value for each checked state', () => {
  const messages = {
    'checkbox.checked': 'Cochée',
    'checkbox.unchecked': 'Décochée',
    'checkbox.mixed': 'Partiellement cochée',
  }
  const scene = (checked: boolean | 'indeterminate') => (
    <ThestralUIProvider config={config}>
      <MessageProvider messages={messages}>
        <Checkbox native checked={checked} aria-label="Repas" />
      </MessageProvider>
    </ThestralUIProvider>
  )
  const page = render(scene(false))
  const host = () =>
    page.UNSAFE_root.findByType('SystemInputView' as never).props.configuration
  expect(host()).toMatchObject({ value: 'false', accessibilityValue: 'Décochée' })
  page.rerender(scene(true))
  expect(host()).toMatchObject({ value: 'true', accessibilityValue: 'Cochée' })
  page.rerender(scene('indeterminate'))
  expect(host()).toMatchObject({
    value: 'mixed',
    accessibilityValue: 'Partiellement cochée',
  })
})

test('an explicit accessible checkbox value overrides the default wording', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Checkbox native checked accessibilityValue={{ text: 'Receive daily mail' }} />
    </ThestralUIProvider>
  )
  expect(
    page.UNSAFE_root.findByType('SystemInputView' as never).props.configuration
      .accessibilityValue
  ).toBe('Receive daily mail')
})
