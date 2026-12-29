import { render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { XGroup } from '@thestralui/ui/components/layout/group/index'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('an RTL row removes its shared edges on the inline side', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <XGroup direction="rtl">
        <XGroup.Item>
          <button type="button">First</button>
        </XGroup.Item>
        <XGroup.Item>
          <button type="button">Last</button>
        </XGroup.Item>
      </XGroup>
    </ThestralUIProvider>
  )
  expect(page.getByText('First').style.borderTopLeftRadius).toMatch(/^0(px)?$/)
  expect(page.getByText('Last').style.borderRightWidth).toBe('0px')
  expect(page.getByText('Last').style.borderTopRightRadius).toMatch(/^0(px)?$/)
})
