import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { focusFocusable, registerFocusable, useFocusable } from 'thestralui/unstyled'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const handle = { focus: vi.fn(), setSelection: vi.fn() }
async function render(child: React.ReactNode, node: object = handle) {
  const screen = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(screen)
    else tree = create(screen, { createNodeMock: () => node })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.clearAllMocks()
})
function Editor({
  value,
  id,
  defaultValue,
}: {
  value?: string
  id: string
  defaultValue?: string
}) {
  const { ref } = useFocusable({ isInput: true, props: { id, value, defaultValue } })
  return <input ref={ref} />
}
test('selection is opt-in for a registered focusable', () => {
  const focus = vi.fn(),
    focusAndSelect = vi.fn()
  const dispose = registerFocusable('recipient', { focus, focusAndSelect })
  try {
    focusFocusable('recipient')
    expect.soft(focus).toHaveBeenCalledOnce()
    expect.soft(focusAndSelect).not.toHaveBeenCalled()
    focusFocusable('recipient', true)
    expect(focusAndSelect).toHaveBeenCalledOnce()
  } finally {
    dispose()
  }
})
test('selection uses the current controlled length and recycled default text', async () => {
  await render(<Editor id="recipient" value="A" />)
  await render(<Editor id="recipient" value="Lauren" />)
  focusFocusable('recipient', true)
  expect.soft(handle.setSelection).toHaveBeenLastCalledWith(0, 6)
  await render(<Editor id="sender" defaultValue="Alex" />)
  focusFocusable('sender', true)
  expect(handle.setSelection).toHaveBeenLastCalledWith(0, 4)
})
test('custom editors can own the selection operation', async () => {
  const focusAndSelect = vi.fn()
  await render(<Editor id="recipient" value="Tom" />, { ...handle, focusAndSelect })
  focusFocusable('recipient', true)
  expect(focusAndSelect).toHaveBeenCalledOnce()
  expect(handle.setSelection).not.toHaveBeenCalled()
})
test('the public input selects the current contents on request', async () => {
  await render(<Input id="recipient" value="Lauren" />)
  await act(async () => focusFocusable('recipient', true))
  expect(handle.setSelection).toHaveBeenCalledWith(0, 6)
})
