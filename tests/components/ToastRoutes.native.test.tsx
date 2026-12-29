import { act, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { Toast, toast, useToasts } from '@thestralui/ui/components/overlays/toast/index'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

function Status({ id }: { id: string }) {
  const { toasts } = useToasts()
  return (
    <Text testID={id}>
      {toasts.map((t) => [t.title, t.action?.label].join('')).join(',')}
    </Text>
  )
}

function scene(first = 'a') {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Toast toasterId={first}>
        <Status id="first" />
      </Toast>
      <Toast toasterId="b">
        <Status id="second" />
      </Toast>
    </ThestralUIProvider>
  )
}

test('moving a toast id retires the original card and never inherits its commands', () => {
  const page = render(scene())
  act(() => {
    toast('Old', {
      id: 'move',
      toasterId: 'a',
      action: { label: 'Retry', onClick: vi.fn() },
    })
  })
  expect(page.getByText('OldRetry')).toBeTruthy()
  act(() => {
    toast('New', { id: 'move', toasterId: 'b' })
  })
  expect(page.queryByText('OldRetry')).toBeNull()
  expect(page.getByText('New')).toBeTruthy()
})

test('a reused toast root drops the previous channel at commit', () => {
  const page = render(scene())
  act(() => {
    toast('Private', { id: 'private', toasterId: 'a' })
  })
  expect(page.getByText('Private')).toBeTruthy()
  page.rerender(scene('c'))
  expect(page.queryByText('Private')).toBeNull()
})
