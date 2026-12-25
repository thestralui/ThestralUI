import { getBurnt } from '@thestralui/native'
import { Alert } from 'react-native'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '../toast/src/dispatchNativeToast.native'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  Alert: { alert: vi.fn() },
}))

test('an iOS primary-only toast offers a single named action and rejects a stale callback', () => {
  const burnt = getBurnt()
  const saved = { ...burnt.state }
  const alert = vi.spyOn(Alert, 'alert').mockImplementation(() => {})
  const onClick = vi.fn()
  try {
    burnt.set({ enabled: true, toast: vi.fn(), dismissAllAlerts: vi.fn() })
    const queue = createNativeToastQueue()
    queue.dispatch(
      { id: 'news', title: 'Update', action: { label: 'Read', onClick } },
      { duration: 3000 }
    )
    const buttons = alert.mock.calls[0][2]!
    expect(buttons.map((b) => b.text)).toEqual(['Read'])
    queue.dismiss('news')
    buttons[0].onPress?.()
    expect(onClick).not.toHaveBeenCalled()
    queue.dispatch(
      { id: 'next', title: 'Next', action: { label: 'Open', onClick } },
      { duration: 3000, closeLabel: 'Fermer' }
    )
    const localized = alert.mock.calls[1][2]!
    expect(localized.map((b) => b.text)).toEqual(['Fermer', 'Open'])
    localized[0].onPress?.()
    expect(onClick).not.toHaveBeenCalled()
    queue.dispose()
  } finally {
    alert.mockRestore()
    burnt.set(saved)
  }
})
