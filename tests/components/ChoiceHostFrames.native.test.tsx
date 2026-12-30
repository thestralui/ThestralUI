import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test.each(['checkbox', 'radio'])(
  'the system %s retains its layout constraints and native styles',
  (kind) => {
    const props = {
      width: 124,
      height: 55,
      marginLeft: 7,
      position: 'absolute',
      flex: 2,
      style: { marginRight: 6 },
    } as const
    const page = mount(
      kind === 'checkbox' ? (
        <Checkbox native {...props} />
      ) : (
        <RadioGroup native>
          <RadioGroup.Item value="a" {...props} />
        </RadioGroup>
      )
    )
    const host = page.UNSAFE_root.findByType('SystemInputView' as never)
    const style = Object.assign({}, ...[host.props.style].flat(Infinity))
    expect(style).toMatchObject({
      width: 124,
      height: 55,
      marginLeft: 7,
      marginRight: 6,
      position: 'absolute',
    })
    expect(style.flexGrow ?? style.flex).toBe(2)
  }
)
