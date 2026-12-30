import './primitiveHostContracts'
import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  MessageProvider,
  Text,
  ThestralUIProvider,
  View,
  createThestralUI,
} from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { getNativeCapabilities } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'

test.each(['light', 'dark'] as const)(
  'Material AlertDialog preserves the %s theme, action roles and dismissal policy',
  async (theme) => {
    const material = getNativeCapabilities().modules.ThestralMaterial
    const previous = {
      dialog: material.dialog,
      dialogCancellation: material.dialogCancellation,
    }
    const dialog = vi.fn().mockResolvedValue({ action: theme === 'dark' ? '3' : null })
    Object.assign(material, { dialog, dialogCancellation: true })
    const change = vi.fn()
    const remove = vi.fn()
    const cancel = vi.fn()
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    let tree: ReactTestRenderer | undefined
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config} defaultTheme={theme}>
            <AlertDialog
              native
              defaultOpen
              cancelable={theme === 'light'}
              onOpenChange={change}
            >
              <AlertDialog.Content>
                <AlertDialog.Title>Remove trip?</AlertDialog.Title>
                <AlertDialog.Description>This cannot be undone.</AlertDialog.Description>
                <AlertDialog.Cancel onPress={cancel}>Cancel</AlertDialog.Cancel>
                <AlertDialog.Action>Archive</AlertDialog.Action>
                <AlertDialog.Action>Export</AlertDialog.Action>
                <AlertDialog.Destructive onPress={remove}>Delete</AlertDialog.Destructive>
              </AlertDialog.Content>
            </AlertDialog>
          </ThestralUIProvider>
        )
      })
      expect(dialog).toHaveBeenCalledExactlyOnceWith(
        {
          id: expect.any(String),
          title: 'Remove trip?',
          message: 'This cannot be undone.',
          cancelable: theme === 'light',
          actions: [
            { id: '0', title: 'Cancel', role: 'cancel' },
            { id: '1', title: 'Archive' },
            { id: '2', title: 'Export' },
            { id: '3', title: 'Delete', role: 'destructive' },
          ],
        },
        false,
        theme === 'dark'
      )
      expect(change).toHaveBeenCalledExactlyOnceWith(false)
      expect(cancel).not.toHaveBeenCalled()
      expect(remove).toHaveBeenCalledTimes(theme === 'dark' ? 1 : 0)
    } finally {
      await act(async () => tree?.unmount())
      Object.assign(material, previous)
    }
  }
)

test('Material Snackbar keeps the description, routes the current action once and ignores stale dismissals', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const showToast = vi.fn(),
    dismissToast = vi.fn(),
    onClick = vi.fn()
  const callbacks: Array<(state: string) => void> = []
  showToast.mockImplementation(
    () =>
      new Promise((resolve) => {
        callbacks.push(resolve)
      })
  )
  const initial = { showToast: material.showToast, dismissToast: material.dismissToast }
  Object.assign(material, { showToast, dismissToast })
  try {
    const queue = createNativeToastQueue()
    const note = {
      id: 20,
      title: <>Saved {2}</>,
      description: 'To Library',
      action: { label: 'Undo', onClick },
    }
    queue.dispatch(note, { duration: 3000 })
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      id: '20',
      title: 'Saved 2',
      description: 'To Library',
      duration: 3000,
      action: 'Undo',
    })
    queue.dispatch({ ...note, title: 'Saved 3' }, { duration: 3000 })
    expect(dismissToast).toHaveBeenCalledExactlyOnceWith('20')
    callbacks[0]('action')
    await Promise.resolve()
    expect(onClick).not.toHaveBeenCalled()
    callbacks[1]('action')
    await Promise.resolve()
    expect(onClick).toHaveBeenCalledOnce()
    queue.dispatch({ ...note, id: 21 }, { duration: 3000 })
    queue.dismiss(21)
    expect(dismissToast).toHaveBeenLastCalledWith('21')
    callbacks[2]('action')
    await Promise.resolve()
    expect(onClick).toHaveBeenCalledOnce()
    queue.dispose()
  } finally {
    Object.assign(material, initial)
  }
})

test('a narrow toast root requests Android messages only when opted in, including a title by itself', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const original = { showToast: material.showToast, dismissToast: material.dismissToast }
  const showToast = vi.fn().mockResolvedValue('timeout')
  Object.assign(material, { showToast, dismissToast: vi.fn() })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <View width={160}>
            <Toast toasterId="same">
              <Toast.Viewport portalToRoot={false}>
                <Toast.List />
              </Toast.Viewport>
            </Toast>
            <Toast toasterId="ios" native="ios">
              <Toast.Viewport portalToRoot={false}>
                <Toast.List />
              </Toast.Viewport>
            </Toast>
            <Toast toasterId="device" native={['android']} duration={2000}>
              <Toast.List />
            </Toast>
          </View>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      toast('In app', { toasterId: 'same' })
      toast('In app too', { toasterId: 'ios' })
    })
    expect(showToast).not.toHaveBeenCalled()
    const rendered = (label: string) =>
      tree!.root.findAll(
        (node) => typeof node.type === 'string' && node.children.includes(label)
      ).length
    expect(rendered('In app too')).toBeGreaterThan(0)
    expect(rendered('In app')).toBeGreaterThan(0)
    const onAutoClose = vi.fn()
    const onDismiss = vi.fn()
    await act(async () => {
      toast('Saved', { toasterId: 'device', id: 'ok', onAutoClose, onDismiss })
    })
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      id: 'ok',
      title: 'Saved',
      description: undefined,
      duration: 2000,
      action: undefined,
    })
    expect(rendered('Saved')).toBe(0)
    expect(onAutoClose).toHaveBeenCalledOnce()
    expect(onDismiss).not.toHaveBeenCalled()
  } finally {
    await act(async () => {
      tree?.unmount()
    })
    toast.dismiss()
    Object.assign(material, original)
  }
})

test('Android reads custom toast text and descriptions without posting blank messages', () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const original = { showToast: material.showToast, dismissToast: material.dismissToast }
  const showToast = vi.fn().mockResolvedValue('dismissed')
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  Object.assign(material, { showToast, dismissToast: vi.fn() })
  const queue = createNativeToastQueue()
  const dispatchLatest = () =>
    queue.dispatch(toast.getHistory().at(-1)!, { duration: 2000 })
  try {
    toast.custom(() => (
      <Text>
        Saved <Text>{2}</Text>
      </Text>
    ))
    dispatchLatest()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('custom toast'))
    expect(showToast).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Saved 2' })
    )
    toast.custom(() => <View />, { description: 'Library updated' })
    dispatchLatest()
    expect(showToast).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: '', description: 'Library updated' })
    )
    toast.custom(() => <View />, { description: '   ' })
    expect(dispatchLatest).toThrow(/Toast on android.*displayable text/)
    expect(showToast).toHaveBeenCalledTimes(2)
  } finally {
    queue.dispose()
    toast.dismiss()
    warn.mockRestore()
    Object.assign(material, original)
  }
})

test('Android warns only when a plain title requests a non-system duration', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const original = { showToast: material.showToast, dismissToast: material.dismissToast }
  const showToast = vi.fn().mockResolvedValue('dismissed')
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  Object.assign(material, { showToast, dismissToast: vi.fn() })
  const queue = createNativeToastQueue()
  try {
    const note = { id: 'saved', title: 'Saved' }
    queue.dispatch(note, { duration: 2000 })
    queue.dispatch(note, { duration: 3500 })
    queue.dispatch(note, { duration: 4000, usesDefaultDuration: true })
    queue.dispatch({ ...note, description: 'Library updated' }, { duration: Infinity })
    queue.dispatch({ ...note, action: { label: 'Undo' } }, { duration: 10000 })
    expect(warn).not.toHaveBeenCalled()
    queue.dispatch({ ...note, duration: 10000 }, { duration: 2000 })
    queue.dispatch({ ...note, duration: Infinity }, { duration: 3500 })
    queue.dispatch(note, { duration: 10000 })
    expect(warn).toHaveBeenCalledTimes(3)
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/Android Toast.*2000.*3500/))
    expect(showToast).toHaveBeenCalledTimes(8)

    await toast
      .promise(Promise.resolve(true), { loading: 'Saving', success: 'Saved' })
      ?.unwrap()
    const saved = toast.getHistory().at(-1)!
    queue.dispatch(saved, { duration: 4000, usesDefaultDuration: true })
    expect(warn).toHaveBeenCalledTimes(3)
    toast('Pinned', { id: saved.id, duration: Infinity })
    queue.dispatch(toast.getHistory().at(-1)!, {
      duration: 4000,
      usesDefaultDuration: true,
    })
    expect(warn).toHaveBeenCalledTimes(4)
    toast.dismiss(saved.id)
  } finally {
    queue.dispose()
    warn.mockRestore()
    Object.assign(material, original)
  }
})

test('Android keeps loading messages open and restores the root duration when a promise settles', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const original = { showToast: material.showToast, dismissToast: material.dismissToast }
  // Indefinite messages stay pending while their promise resolves. A
  // dismissal is an explicit user action and would retire the promise.
  const showToast = vi.fn(({ duration }) =>
    duration === -2 ? new Promise<string>(() => {}) : Promise.resolve('timeout')
  )
  Object.assign(material, { showToast, dismissToast: vi.fn() })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Toast native duration={3200}>
            <Toast.List />
          </Toast>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      toast.loading('Waiting')
      toast.loading('Brief wait', { duration: 1500 })
      toast('Pinned', { description: 'Keep open', duration: Infinity })
      const saved = toast.promise(Promise.resolve(true), {
        loading: 'Saving',
        success: 'Saved',
        description: 'To Library',
      })
      await saved?.unwrap()
      const failed = toast.promise(Promise.reject(new Error('offline')), {
        loading: 'Sending',
        error: 'Failed',
        description: 'Try again',
      })
      await expect(failed?.unwrap()).rejects.toThrow('offline')
    })
    expect(showToast.mock.calls.map(([note]) => [note.title, note.duration])).toEqual([
      ['Waiting', -2],
      ['Brief wait', 1500],
      ['Pinned', -2],
      ['Saving', -2],
      ['Saved', 3200],
      ['Sending', -2],
      ['Failed', 3200],
    ])
  } finally {
    await act(async () => tree?.unmount())
    toast.dismiss()
    Object.assign(material, original)
  }
})

test('Android forwards both choices for an indefinite loading message', () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const original = { showToast: material.showToast, dismissToast: material.dismissToast }
  const showToast = vi.fn().mockResolvedValue('dismissed')
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  Object.assign(material, { showToast, dismissToast: vi.fn() })
  try {
    const queue = createNativeToastQueue()
    queue.dispatch(
      {
        id: 'working',
        title: 'Saving',
        description: 'To Library',
        type: 'loading',
        duration: Infinity,
        action: { label: 'Stop' },
        cancel: { label: 'Cancel' },
      },
      { duration: 4000 }
    )
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      id: 'working',
      title: 'Saving',
      description: 'To Library',
      duration: -2,
      action: 'Stop',
      cancel: 'Cancel',
      loading: true,
    })
    expect(warn).not.toHaveBeenCalled()
    queue.dispose()
    expect(material.dismissToast).toHaveBeenCalledWith('working')
  } finally {
    warn.mockRestore()
    Object.assign(material, original)
  }
})

test('a Material Select speaks the current choice with only the authored label and catalog separator', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const picker = (label: string | undefined, value: string, separator: string) => (
    <ThestralUIProvider config={config}>
      <MessageProvider messages={{ 'select.valueSeparator': separator }}>
        <Select native value={value}>
          <Select.Trigger accessibilityLabel={label}>
            <Select.Value placeholder="選択" />
          </Select.Trigger>
          <Select.Item value="x" textValue="京都">
            Other text
          </Select.Item>
          <Select.Item value="y">東京</Select.Item>
        </Select>
      </MessageProvider>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(picker(undefined, 'x', '、'))
  })
  try {
    const current = () =>
      tree.root.findByType('MaterialInputView' as never).props.configuration
    expect(current().accessibilityLabel).toBe('京都')
    await act(async () => tree.update(picker('都市', 'x', '、')))
    expect(current()).toMatchObject({
      accessibilityLabel: '都市、京都',
      label: '都市',
      value: 'x',
    })
    await act(async () => tree.update(picker('都市', 'y', '・')))
    expect(current().accessibilityLabel).toBe('都市・東京')
    await act(async () => tree.update(picker('  ', '', '・')))
    expect(current().accessibilityLabel).toBe('選択')
  } finally {
    await act(async () => tree.unmount())
  }
})
