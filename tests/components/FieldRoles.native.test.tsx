import { cleanup, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { GlassButton } from 'thestralui/glass/same-style'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { afterEach, expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
afterEach(cleanup)
test('native spinner respects an authored accessibility role', () => {
  const app = render(
    <ThestralUIProvider config={config}>
      <Spinner testID="waiting" accessibilityRole="image" />
    </ThestralUIProvider>
  )
  const props = app.getByTestId('waiting').props
  expect(props.role ?? props.accessibilityRole).toBe('image')
})
test('drawn glass buttons respect an authored accessibility role', () => {
  const app = render(
    <ThestralUIProvider config={config}>
      <GlassButton filled title="Open" testID="go" accessibilityRole="link" />
    </ThestralUIProvider>
  )
  const props = app.getByTestId('go').props
  expect(props.role ?? props.accessibilityRole).toBe('link')
})

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  ActivityIndicator: 'ActivityIndicator',
}))
