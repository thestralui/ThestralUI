import { createRef, useImperativeHandle, type Ref } from 'react'
import { act, create } from 'react-test-renderer'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { getNativeCapabilities } from '@thestralui/constants'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from '@thestralui/glass/action'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (original) => {
  const native = await original<typeof import('react-native')>()
  return { ...native, Platform: { ...native.Platform, OS: 'ios', Version: '26.2' } }
})

function Consumer({ handle }: { handle: Ref<PresentationActions> }) {
  const actions = useActionPresentation()
  useImperativeHandle(handle, () => actions, [actions])
  return null
}

test('missing UIKit presentation hosts fail before an action can draw a JS surface', async () => {
  vi.resetModules()
  vi.stubGlobal('expo', { modules: { ThestralGlass: { liquidGlassActive: false } } })
  try {
    const { validateNativeControls } = await import('@thestralui/constants')
    for (const name of ['Alert', 'AlertTextField', 'ActionSheet', 'ShareSheet'] as const)
      expect(() => validateNativeControls([name])).toThrow(
        new RegExp(name + '.*ios.*ThestralPresentation')
      )
  } finally {
    vi.unstubAllGlobals()
  }
})

test('iOS compatibility mode presents alerts, fields, anchored actions and sharing through UIKit', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const handle = createRef<PresentationActions>()
  const native = {
    alert: vi
      .fn()
      .mockResolvedValueOnce({ action: 'save', values: {} })
      .mockResolvedValueOnce({ action: 'save', values: { name: 'Oslo' } }),
    actionSheet: vi.fn().mockResolvedValue({ action: 'save', values: {} }),
    share: vi.fn().mockResolvedValue({ completed: true, activityType: 'copy' }),
  }
  Object.assign(getNativeCapabilities().modules.ThestralPresentation, native)
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <ActionPresentationProvider>
            <Consumer handle={handle} />
          </ActionPresentationProvider>
        </ThestralUIProvider>
      )
    })
    const dialog = { title: 'Save a stop', actions: [{ id: 'save', title: 'Save' }] }
    const field = { ...dialog, fields: [{ id: 'name', placeholder: 'City' }] }
    const sheet = { ...dialog, anchorID: 'options' }
    const share = { anchorID: 'share', items: [{ type: 'text' as const, value: 'Oslo' }] }
    const actions = handle.current!
    const alert = actions.alert(dialog)
    expect(native.alert).toHaveBeenNthCalledWith(1, dialog)
    await expect(alert).resolves.toEqual({ action: 'save', values: {} })
    const edit = actions.alert(field)
    expect(native.alert).toHaveBeenNthCalledWith(2, field)
    await expect(edit).resolves.toEqual({ action: 'save', values: { name: 'Oslo' } })
    const choice = actions.actionSheet(sheet)
    expect(native.actionSheet).toHaveBeenCalledExactlyOnceWith(sheet)
    await expect(choice).resolves.toEqual({ action: 'save', values: {} })
    const activity = actions.share(share)
    expect(native.share).toHaveBeenCalledExactlyOnceWith(share)
    await expect(activity).resolves.toEqual({ completed: true, activityType: 'copy' })
  } finally {
    if (tree) await act(async () => tree.unmount())
    vi.unstubAllGlobals()
  }
})
