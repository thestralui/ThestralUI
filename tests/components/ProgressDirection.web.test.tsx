import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('a half-filled progress track starts at the leading edge in both directions', async () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Progress direction="ltr" value={50}>
        <Progress.Indicator disableClassName testID="left" />
      </Progress>
      <Progress direction="rtl" value={50}>
        <Progress.Indicator disableClassName testID="right" />
      </Progress>
      <div dir="rtl">
        <Progress value={50}>
          <Progress.Indicator disableClassName testID="inherited" />
        </Progress>
      </div>
    </ThestralUIProvider>
  )
  const offset = (id: string) => page.getByTestId(id).style.transform
  await waitFor(() => {
    expect(offset('left')).toBe('translateX(-75%)')
    expect(offset('right')).toBe('translateX(75%)')
    expect(offset('inherited')).toBe('translateX(75%)')
  })
})
