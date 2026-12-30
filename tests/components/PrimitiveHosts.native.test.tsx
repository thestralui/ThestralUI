import './primitiveHostContracts'
import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { getBurnt } from 'thestralui/native'
import { Alert } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'

test('the native primitive contracts ran in the iOS compatibility startup configuration', () => {
  expect(getNativeCapabilities()).toMatchObject({
    platform: 'ios',
    version: 26,
    liquidGlassActive: false,
  })
})

test('an unlinked iOS toast host fails immediately and a linked host updates and dismisses by id', () => {
  const burnt = getBurnt(),
    saved = burnt.state
  const toast = vi.fn(),
    dismissAllAlerts = vi.fn()
  try {
    burnt.set({ enabled: false, toast: null, dismissAllAlerts: null })
    expect(() => createNativeToastQueue()).toThrow(/Toast on ios.*setupBurnt\(\)/)
    burnt.set({ enabled: true, toast, dismissAllAlerts })
    const queue = createNativeToastQueue()
    const options = { duration: 4500 }
    queue.dispatch({ id: 0, title: 'Fetching', type: 'loading' }, options)
    expect(toast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ title: 'Fetching', duration: 2_147_483_647 / 1000 })
    )
    expect(dismissAllAlerts).not.toHaveBeenCalled()
    queue.dispatch({ id: 0, title: <>Ready {2}</>, description: 'Saved' }, options)
    expect(toast).toHaveBeenCalledTimes(2)
    expect(toast).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ title: 'Ready 2', message: 'Saved', duration: 4.5 })
    )
    expect(dismissAllAlerts).toHaveBeenCalledTimes(1)
    queue.dispatch({ id: 0, title: 'Updated' }, options)
    expect(toast).toHaveBeenCalledTimes(3)
    expect(toast).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ title: 'Updated', duration: 4.5 })
    )
    expect(dismissAllAlerts).toHaveBeenCalledTimes(2)
    queue.dismiss(1)
    expect(dismissAllAlerts).toHaveBeenCalledTimes(2)
    queue.dismiss(0)
    expect(dismissAllAlerts).toHaveBeenCalledTimes(3)
    queue.dispose()
    expect(dismissAllAlerts).toHaveBeenCalledTimes(3)
  } finally {
    burnt.set(saved)
  }
})

test.each(['1', null])(
  'iOS AlertDialog presents from the app window and closes on %s',
  async (action) => {
    const presentation = getNativeCapabilities().modules.ThestralPresentation
    const previous = presentation.alert
    const alert = vi.fn().mockResolvedValue({ action, values: {} })
    presentation.alert = alert
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const change = vi.fn()
    const remove = vi.fn()
    let tree: ReactTestRenderer | undefined
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <AlertDialog native defaultOpen onOpenChange={change}>
              <AlertDialog.Content>
                <AlertDialog.Title>Remove trip?</AlertDialog.Title>
                <AlertDialog.Description>This cannot be undone.</AlertDialog.Description>
                <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
                <AlertDialog.Destructive onPress={remove}>Delete</AlertDialog.Destructive>
              </AlertDialog.Content>
            </AlertDialog>
          </ThestralUIProvider>
        )
      })
      expect(Alert.alert).not.toHaveBeenCalled()
      expect(alert).toHaveBeenCalledExactlyOnceWith({
        id: expect.any(String),
        title: 'Remove trip?',
        message: 'This cannot be undone.',
        cancelable: true,
        actions: [
          { id: '0', title: 'Cancel', role: 'cancel' },
          { id: '1', title: 'Delete', role: 'destructive' },
        ],
      })
      expect(remove).toHaveBeenCalledTimes(action ? 1 : 0)
      expect(change).toHaveBeenCalledExactlyOnceWith(false)
    } finally {
      await act(async () => tree?.unmount())
      presentation.alert = previous
    }
  }
)
