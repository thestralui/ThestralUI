import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { test, expect } from 'vitest'
import { XGroup } from '@thestralui/ui/components/layout/group/index'
const config = createThestralUI(getDefaultThestralUIConfig())

test('raw DOM controls receive connecting edges through style', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <XGroup>
        <XGroup.Item>
          <button type="button">First</button>
        </XGroup.Item>
        <XGroup.Item>
          <button type="button">Last</button>
        </XGroup.Item>
      </XGroup>
    </ThestralUIProvider>
  )
  expect(page.getByText('Last').style.borderLeftWidth).toBe('0px')
  expect(page.getByText('First').style.borderTopRightRadius).toMatch(/^0(px)?$/)
})
