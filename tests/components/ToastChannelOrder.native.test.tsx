import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { getNativeCapabilities } from 'thestralui/styling'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getBurnt } from 'thestralui/native'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})

test.each([
  ['target', 'source'],
  ['source', 'target'],
])(
  'native channels retire the old owner before showing the new notice with %s mounted before %s',
  async (first, second) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const android = process.env.TEST_NATIVE_PLATFORM === 'android'
    const material = getNativeCapabilities().modules.ThestralMaterialControls
    const burnt = getBurnt()
    const originalBurnt = { ...burnt.state }
    const originalMaterial = android
      ? { showToast: material.showToast, dismissToast: material.dismissToast }
      : null
    const commands: string[] = []
    const show = vi.fn(({ title }: { title: string }) => {
      commands.push('show ' + title)
      return new Promise<string>(() => {})
    })
    const dismiss = vi.fn(() => {
      commands.push('dismiss')
    })
    const onDismiss = vi.fn()
    let tree: ReactTestRenderer | undefined
    try {
      if (android) Object.assign(material, { showToast: show, dismissToast: dismiss })
      else burnt.set({ enabled: true, toast: show, dismissAllAlerts: dismiss })
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <Toast native toasterId={first}>
              {null}
            </Toast>
            <Toast native toasterId={second}>
              {null}
            </Toast>
          </ThestralUIProvider>
        )
      })
      const id = 'move-' + first
      await act(async () => {
        toast('Old', { id, toasterId: 'source', onDismiss })
      })
      await act(async () => {
        toast('New', { id, toasterId: 'target' })
      })
      expect(commands).toEqual(['show Old', 'dismiss', 'show New'])
      expect(onDismiss).not.toHaveBeenCalled()
    } finally {
      await act(async () => tree?.unmount())
      if (originalMaterial) Object.assign(material, originalMaterial)
      else burnt.set(originalBurnt)
    }
  }
)

test.each([true, false])(
  'a previous loading task cannot replace or dismiss a moved toast (result card %s)',
  async (hasResult) => {
    let complete!: (value: string) => void
    const task = new Promise<string>((resolve) => {
      complete = resolve
    })
    const success = vi.fn((value: string) => value)
    const notice = toast.promise(task, {
      loading: 'Pending',
      ...(hasResult && { success }),
    })!
    const id = Number(notice)
    toast('New owner', { id, toasterId: 'destination' })
    complete('Old content')
    await expect(notice.unwrap()).resolves.toBe('Old content')
    expect(toast.getToasts().find((item) => item.id === id)).toMatchObject({
      title: 'New owner',
      toasterId: 'destination',
    })
    expect(success).not.toHaveBeenCalled()
  }
)
