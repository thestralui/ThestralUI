import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { RadioGroup } from 'thestralui'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(defaultConfig)
test.each([30, '$4'])(
  'a radio with a runtime size of %s keeps a non-empty mark',
  (size) => {
    const legacyProps: Record<string, unknown> = { size }
    const page = render(
      <ThestralUIProvider config={config}>
        <RadioGroup>
          <RadioGroup.Item value="a" {...legacyProps} testID="mark" />
        </RadioGroup>
      </ThestralUIProvider>
    )
    const style = Object.assign(
      {},
      ...[page.getByTestId('mark').props.style].flat(Infinity)
    )
    expect(style.width).toBeGreaterThan(0)
    expect(style.height).toBe(style.width)
  }
)
