import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { CodeInput } from 'thestralui/code-input'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('CodeInput advertises one-time codes on the editable field in both looks', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <CodeInput testID="drawn" label="Verification code" native={false} />
      <CodeInput testID="system" label="Recovery code" native />
    </ThestralUIProvider>
  )
  for (const id of ['drawn', 'system']) {
    const editor = page.getByTestId(id)
    expect(editor.props.inputMode).toBe('numeric')
    if (android) expect(editor.props.autoComplete).toBe('sms-otp')
    else expect(editor.props.textContentType).toBe('oneTimeCode')
  }
})

function fields(children: React.ReactNode) {
  const page = render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)
  return page.UNSAFE_root.findAllByType(
    (android ? 'MaterialTextFieldView' : 'SystemInputView') as never
  ).map((node) => node.props.configuration)
}
if (android) {
  test('Material receives recognized autofill hints for grouped and compound fields', () => {
    const values = fields(
      <>
        <Input native autoComplete="section-account shipping home email" />
        <Input native autoComplete="billing postal-code" />
        <Input native autoComplete="given-name" />
        <Input native autoComplete="section-payment cc-number" />
        <Input
          native
          autoComplete="section-signup new-password webauthn"
          type="password"
        />
        <Input native autoComplete="shipping street-address" />
        <Input native autoComplete="one-time-code" />
        <Input native autoComplete="billing email" importantForAutofill="no" />
      </>
    )
    expect(values.map((v) => v.autoComplete)).toEqual([
      'email',
      'postalCode',
      'personGivenName',
      'creditCardNumber',
      'new-password',
      'streetAddress',
      'one-time-code',
      'off',
    ])
  })
} else {
  test('UIKit derives its content type from autofill and preserves an explicit content type', () => {
    const values = fields(
      <>
        <Input native type="password" autoComplete="new-password" />
        <Input native type="password" autoComplete="current-password" />
        <Input native type="password" autoComplete="off" />
        <Input native autoComplete="section-login username webauthn" />
        <Input native autoComplete="email" />
        <Input native autoComplete="one-time-code" />
        <Input native autoComplete="new-password" textContentType="oneTimeCode" />
        <Input native type="password" />
      </>
    )
    expect(values.map((v) => v.textContentType)).toEqual([
      'newPassword',
      'password',
      'none',
      'username',
      'emailAddress',
      'oneTimeCode',
      'oneTimeCode',
      'password',
    ])
  })
}
