import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { getNativeCapabilities } from '@thestralui/constants'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type DialogResult,
  type PresentationActions,
  type ShareResult,
} from '@thestralui/glass/action'
import { createRef, useImperativeHandle } from 'react'
import { View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, onTestFinished, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const { platform, modules } = getNativeCapabilities()
const android = platform === 'android'
const cancellation = { action: null, values: {} }
const declined = { completed: false, activityType: null }
const trip = { title: 'Trip', items: [{ type: 'text' as const, value: 'Oslo' }] }
const save = { title: 'Save trip', actions: [{ id: 'save', title: 'Save' }] }

export async function mountPresentation(theme: 'light' | 'dark' = 'light') {
  const alert = vi.fn()
  const actionSheet = android ? alert : vi.fn()
  const share = vi.fn()
  const host = android ? modules.ThestralMaterial : modules.ThestralPresentation
  const methods = android
    ? { dialog: alert, shareText: share }
    : { alert, actionSheet, share }
  const initial = Object.getOwnPropertyDescriptors(host)
  Object.assign(host, methods)
  const api = createRef<PresentationActions>()
  function Screen() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return <View testID="underlying-screen" />
  }
  let tree!: ReactTestRenderer
  let closed = false
  async function close() {
    if (closed) return
    closed = true
    await act(async () => tree?.unmount())
  }
  onTestFinished(async () => {
    await close()
    for (const key of Object.keys(methods)) {
      if (initial[key]) Object.defineProperty(host, key, initial[key])
      else delete host[key]
    }
  })
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <ActionPresentationProvider>
          <Screen />
        </ActionPresentationProvider>
      </ThestralUIProvider>
    )
  })
  function expectOnlyScreen() {
    const hosts = tree.root.findAll((node) => typeof node.type === 'string')
    expect(hosts.map((node) => node.props.testID)).toEqual(['underlying-screen'])
  }
  return { actions: api.current!, alert, actionSheet, share, close, expectOnlyScreen }
}

test.each(['light', 'dark'] as const)(
  'native %s alert delegates both editable values, labels and destructive actions without adding a JS dialog',
  async (theme) => {
    const { actions, alert, expectOnlyScreen } = await mountPresentation(theme)
    const response = Promise.withResolvers<DialogResult>()
    alert.mockReturnValueOnce(response.promise)
    const request = {
      title: 'Update booking',
      message: 'Confirm your changes',
      fields: [
        { id: 'city', label: 'City', placeholder: 'Destination', value: 'Oslo' },
        { id: 'pin', label: 'Confirmation code', secure: true },
      ],
      actions: [
        { id: 'cancel', title: 'Cancel', role: 'cancel' as const },
        { id: 'remove', title: 'Remove', role: 'destructive' as const, disabled: true },
        { id: 'apply', title: 'Apply' },
      ],
    }
    const result = actions.alert(request)
    if (android)
      expect(alert).toHaveBeenCalledExactlyOnceWith(request, false, theme === 'dark')
    else expect(alert).toHaveBeenCalledExactlyOnceWith(request)
    expectOnlyScreen()
    const edited = { action: 'apply', values: { city: 'Bergen', pin: '0490' } }
    response.resolve(edited)
    await expect(result).resolves.toEqual(edited)
    expectOnlyScreen()
  }
)

test('native dialogs reject ambiguous controls before the presentation bridge is called', async () => {
  const { actions, alert, actionSheet, expectOnlyScreen } = await mountPresentation()
  await expect(
    actions.alert({ ...save, fields: [{ id: 'a' }, { id: 'a' }] })
  ).rejects.toThrow(/field IDs must be unique/)
  await expect(
    actions.actionSheet({ ...save, actions: [...save.actions, ...save.actions] })
  ).rejects.toThrow(/action IDs must be unique/)
  await expect(actions.alert({ ...save, actions: [] })).rejects.toThrow(
    /at least one action/
  )
  expect(alert).not.toHaveBeenCalled()
  expect(actionSheet).not.toHaveBeenCalled()
  expectOnlyScreen()
})

test('a native action sheet blocks concurrent presentations and releases ownership on dismissal or failure', async () => {
  const { actions, actionSheet, alert, share, expectOnlyScreen } =
    await mountPresentation()
  const open = Promise.withResolvers<DialogResult>()
  const sheet = { ...save, anchorID: 'toolbar-save' }
  actionSheet.mockReturnValueOnce(open.promise)
  const result = actions.actionSheet(sheet)
  if (android) expect(actionSheet).toHaveBeenCalledExactlyOnceWith(sheet, true, false)
  else expect(actionSheet).toHaveBeenCalledExactlyOnceWith(sheet)
  await expect(actions.alert(save)).rejects.toThrow(/Another presentation is active/)
  await expect(actions.share(trip)).rejects.toThrow(/Another presentation is active/)
  expect(share).not.toHaveBeenCalled()
  expect(alert).toHaveBeenCalledTimes(android ? 1 : 0)
  expectOnlyScreen()
  open.resolve(cancellation)
  await expect(result).resolves.toEqual(cancellation)
  alert.mockRejectedValueOnce(new Error('Host closed'))
  await expect(actions.alert(save)).rejects.toThrow('Host closed')
  const next = { action: 'save', values: {} }
  alert.mockResolvedValueOnce(next)
  await expect(actions.alert(save)).resolves.toEqual(next)
  expectOnlyScreen()
})

test('a native chooser forwards the title, complete payload and exclusions once while its result is pending', async () => {
  const { actions, share, alert, expectOnlyScreen } = await mountPresentation()
  const completion = Promise.withResolvers<ShareResult>()
  share.mockReturnValueOnce(completion.promise)
  const request = {
    ...trip,
    anchorID: 'share-trip',
    items: [...trip.items, { type: 'url' as const, value: 'outing://trip/1' }],
    excludedActivityTypes: ['org.example/.Send'],
  }
  const result = actions.share(request)
  if (android)
    expect(share).toHaveBeenCalledExactlyOnceWith('Trip', 'Oslo\nouting://trip/1', [
      'org.example/.Send',
    ])
  else expect(share).toHaveBeenCalledExactlyOnceWith(request)
  expect(alert).not.toHaveBeenCalled()
  await expect(actions.share(request)).rejects.toThrow(/Another presentation is active/)
  expect(share).toHaveBeenCalledOnce()
  expectOnlyScreen()
  const chosen = { completed: true, activityType: 'copy' }
  completion.resolve(chosen)
  await expect(result).resolves.toEqual(chosen)
  share.mockRejectedValueOnce(new Error('Chooser unavailable'))
  await expect(actions.share(request)).rejects.toThrow('Chooser unavailable')
  share.mockResolvedValueOnce(declined)
  await expect(actions.share(request)).resolves.toEqual(declined)
  expectOnlyScreen()
})

test('a retained native presentation API cannot open a window after the owning route leaves', async () => {
  const { actions, alert, actionSheet, share, close } = await mountPresentation()
  await close()
  await expect(actions.alert(save)).resolves.toEqual(cancellation)
  await expect(actions.actionSheet(save)).resolves.toEqual(cancellation)
  await expect(actions.share(trip)).resolves.toEqual(declined)
  expect(alert).not.toHaveBeenCalled()
  expect(actionSheet).not.toHaveBeenCalled()
  expect(share).not.toHaveBeenCalled()
})

test('each native presentation fails on first request without drawing a substitute', async () => {
  const name = android ? 'ThestralMaterial' : 'ThestralPresentation'
  const registry = { ...modules }
  delete registry[name]
  vi.stubGlobal('expo', { modules: registry })
  let tree: ReactTestRenderer | undefined
  try {
    vi.resetModules()
    const { ActionPresentationProvider: Provider, useActionPresentation: useActions } =
      await import('@thestralui/glass/action')
    const { ThestralUIProvider: Root, createThestralUI: makeConfig } =
      await import('@thestralui/core')
    const fresh = makeConfig(getDefaultThestralUIConfig('native'))
    const handle = createRef<PresentationActions>()
    function Consumer() {
      const actions = useActions()
      useImperativeHandle(handle, () => actions)
      return null
    }
    await act(async () => {
      tree = create(
        <Root config={fresh} defaultTheme="light">
          <Provider>
            <Consumer />
          </Provider>
        </Root>
      )
    })
    const api = handle.current!
    const missing = (control: string) =>
      `[ThestralUI] ${control} on ${platform}: Missing native module ${name}. Link it and rebuild the app.`
    await expect(api.alert(save)).rejects.toThrow(missing('Alert'))
    await expect(api.alert({ ...save, fields: [{ id: 'name' }] })).rejects.toThrow(
      missing('AlertTextField')
    )
    await expect(api.actionSheet(save)).rejects.toThrow(missing('ActionSheet'))
    await expect(api.share(trip)).rejects.toThrow(missing('ShareSheet'))
    expect(tree!.toJSON()).toBeNull()
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
