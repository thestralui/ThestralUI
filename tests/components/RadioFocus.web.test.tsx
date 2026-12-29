import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { test, expect } from 'vitest'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { createRef } from 'react'
import type { ThestralUIElement } from 'thestralui/styling'
const config = createThestralUI(getDefaultThestralUIConfig())

test('the forwarded group ref focuses its selected enabled radio', () => {
  const ref = createRef<ThestralUIElement>()
  const page = render(
    <ThestralUIProvider config={config}>
      <RadioGroup defaultValue="selected" ref={ref}>
        <RadioGroup.Item value="first" />
        <RadioGroup.Item value="selected" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  ref.current?.focus()
  expect(document.activeElement).toBe(page.getAllByRole('radio')[1])
})
