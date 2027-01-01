import { expectPresentationColors } from './presentationColorFixture'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Text, ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { createRef, useImperativeHandle } from 'react'
import { expect, test, vi } from 'vitest'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from 'thestralui/glass/action'

const config = createThestralUI(getDefaultThestralUIConfig())

function setup(theme = 'light') {
  const handle = createRef<PresentationActions>()
  function Consumer() {
    const api = useActionPresentation()
    useImperativeHandle(handle, () => api, [api])
    return null
  }
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme={theme}>
      <ActionPresentationProvider>
        <Consumer />
      </ActionPresentationProvider>
    </ThestralUIProvider>
  )
  return { api: handle.current!, tree }
}

test('alert returns edited fields and the activated action; a pending request is protected', async () => {
  const { api, tree } = setup()
  let result!: ReturnType<typeof api.alert>
  act(() => {
    result = api.alert({
      title: 'Pay bill',
      fields: [{ id: 'amount', value: '12.00', placeholder: 'Amount' }],
      actions: [
        { id: 'pay', title: 'Pay' },
        { id: 'cancel', title: 'Cancel', role: 'cancel' },
      ],
    })
  })
  await expect(
    api.actionSheet({ title: 'Other', actions: [{ id: 'x', title: 'X' }] })
  ).rejects.toThrow('active')
  fireEvent.change(tree.getByRole('textbox', { name: 'Amount' }), {
    target: { value: '19.99' },
  })
  fireEvent.click(tree.getByRole('button', { name: 'Pay' }))
  await expect(result).resolves.toEqual({ action: 'pay', values: { amount: '19.99' } })
  expect(tree.queryByRole('dialog')).toBeNull()
  tree.unmount()
})

test('a confirmation initially focuses its enabled cancel action', async () => {
  const { api, tree } = setup()
  act(() => {
    void api.alert({
      title: 'Confirm payment',
      actions: [
        { id: 'pay', title: 'Pay' },
        { id: 'cancel', title: 'Cancel', role: 'cancel' },
      ],
    })
  })
  await waitFor(() =>
    expect(document.activeElement).toBe(tree.getByRole('button', { name: 'Cancel' }))
  )
  tree.unmount()
})

test('action sheet preserves destructive, disabled and cancel actions', async () => {
  const { api, tree } = setup()
  let result!: ReturnType<typeof api.actionSheet>
  act(() => {
    result = api.actionSheet({
      title: 'Venue',
      actions: [
        { id: 'remove', title: 'Remove', role: 'destructive', disabled: true },
        { id: 'leave', title: 'Cancel', role: 'cancel' },
      ],
    })
  })
  expect(
    (tree.getByRole('button', { name: 'Remove' }) as HTMLButtonElement).disabled
  ).toBe(true)
  fireEvent.click(tree.getByRole('button', { name: 'Cancel' }))
  await expect(result).resolves.toEqual({ action: 'leave', values: {} })
  await expect(
    api.alert({
      title: '',
      actions: [
        { id: 'a', title: 'A', role: 'cancel' },
        { id: 'b', title: 'B', role: 'cancel' },
      ],
    })
  ).rejects.toThrow('one cancel action')
  tree.unmount()
})

test('share draws text, URLs and images, and returns cancellation when the presenter unmounts', async () => {
  const { api, tree } = setup()
  let result!: ReturnType<typeof api.share>
  act(() => {
    result = api.share({
      title: 'Share venue',
      items: [
        { type: 'text', value: 'Copper' },
        { type: 'url', value: 'outing://detail/venues-0' },
        { type: 'image', value: 'data:image/png;base64,AA==', name: 'Cover' },
      ],
      excludedActivityTypes: ['com.apple.UIKit.activity.CopyToPasteboard'],
    })
  })
  expect(tree.getByText('Copper')).toBeDefined()
  expect(tree.getByText('outing://detail/venues-0')).toBeDefined()
  expect(tree.getByRole('img', { name: 'Cover' })).toBeDefined()
  expect(tree.queryByRole('button', { name: 'Copy' })).toBeNull()
  tree.unmount()
  await expect(result).resolves.toEqual({ completed: false, activityType: null })
})

test('Web Share receives the local image bytes and the mixed URL and text payload', async () => {
  const share = vi.fn(async (_data: ShareData) => {})
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'share')
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
  const { api, tree } = setup()
  try {
    let result!: ReturnType<typeof api.share>
    act(() => {
      result = api.share({
        items: [
          { type: 'text', value: 'Venue' },
          { type: 'url', value: 'https://example.com/places/1' },
          {
            type: 'image',
            value: 'data:image/png;base64,iVBORw0KGgo=',
            name: 'cover.png',
          },
        ],
      })
    })
    await act(async () => fireEvent.click(tree.getByRole('button', { name: 'Share' })))
    await expect(result).resolves.toEqual({ completed: true, activityType: null })
    const [data] = share.mock.calls[0]
    expect(data).toMatchObject({ text: 'Venue', url: 'https://example.com/places/1' })
    expect(data.files?.[0]).toMatchObject({
      name: 'cover.png',
      type: 'image/png',
      size: 8,
    })
  } finally {
    tree.unmount()
    if (descriptor) Object.defineProperty(navigator, 'share', descriptor)
    else Reflect.deleteProperty(navigator, 'share')
  }
})

test('a payment confirmation opens above the sheet that requested it', () => {
  const handle = createRef<PresentationActions>()
  function Bill() {
    const api = useActionPresentation()
    useImperativeHandle(handle, () => api, [api])
    return (
      <Sheet modal open>
        <Sheet.Overlay />
        <Sheet.Container>
          <Text data-testid="bill">Bill</Text>
        </Sheet.Container>
      </Sheet>
    )
  }
  const tree = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ActionPresentationProvider>
        <Bill />
      </ActionPresentationProvider>
    </ThestralUIProvider>
  )
  function layer(element: HTMLElement) {
    const host = element.closest<HTMLElement>('[style*="contain: strict"]')
    expect(host).toBeTruthy()
    return Number(host!.style.zIndex)
  }
  const bill = layer(tree.getByTestId('bill'))
  act(() => {
    void handle.current!.alert({
      title: 'Confirm',
      actions: [{ id: 'pay', title: 'Pay' }],
    })
  })
  expect(layer(tree.getByRole('button', { name: 'Pay' }))).toBeGreaterThan(bill)
  tree.unmount()
})

test.each(['light', 'dark'])(
  'presentation actions pair the %s surface and label',
  async (theme) => {
    const { api, tree } = setup(theme)
    let result!: ReturnType<typeof api.actionSheet>
    act(() => {
      result = api.actionSheet({
        title: 'Contact',
        actions: [{ id: 'phone', title: 'Call' }],
      })
    })
    const action = tree.getByRole('button', { name: 'Call' })
    const label = tree.getByText('Call')
    expectPresentationColors(action, label, theme)
    const dialog = tree.getByRole('dialog')
    const portal = dialog.closest('[style*="contain: strict"]')!
    const overlay = Array.from(portal.querySelectorAll('[data-state="open"]')).find(
      (node) => getComputedStyle(node).zIndex === '1'
    )!
    expect(getComputedStyle(overlay).backgroundColor).toBe('rgba(0, 0, 0, 0.32)')
    expect(getComputedStyle(dialog).borderRadius).toBe('16px')
    fireEvent.click(action)
    await expect(result).resolves.toMatchObject({ action: 'phone' })
  }
)

test.each(['share', 'actionSheet'] as const)(
  '%s fits a phone bottom edge and a bounded desktop dialog',
  async (kind) => {
    let width = 393
    const viewport = vi
      .spyOn(document.documentElement, 'clientWidth', 'get')
      .mockImplementation(() => width)
    const { api, tree } = setup()
    try {
      act(() => {
        if (kind === 'share')
          void api.share({
            title: 'Venue',
            items: [{ type: 'text', value: 'Amber Window' }],
          })
        else
          void api.actionSheet({
            title: 'Contact',
            actions: [{ id: 'call', title: 'Call' }],
          })
      })
      const frame = tree.getByRole('dialog')
      expect(getComputedStyle(frame).width).toBe('100%')
      expect(getComputedStyle(frame).borderBottomLeftRadius).toBe('0px')
      expect(getComputedStyle(frame.closest('._no_backdrop')!).justifyContent).toBe(
        'flex-end'
      )
      width = 1440
      await act(async () => {
        window.dispatchEvent(new Event('resize'))
      })
      await waitFor(() => expect(getComputedStyle(frame).maxWidth).toBe('460px'))
      expect(getComputedStyle(frame.closest('._no_backdrop')!).justifyContent).toBe(
        'center'
      )
    } finally {
      tree.unmount()
      viewport.mockRestore()
    }
  }
)

test('a prompt uses the styled Input frame inside the dialog', async () => {
  const { api, tree } = setup()
  act(() => {
    void api.alert({
      title: 'Rename',
      fields: [
        { id: 'name', label: 'New name' },
        { id: 'password', label: 'Password', secure: true },
      ],
      actions: [{ id: 'save', title: 'Save' }],
    })
  })
  const name = await tree.findByRole('textbox', { name: 'New name' })
  for (const input of [name, tree.getByLabelText('Password')]) {
    expect(tree.getByRole('dialog').contains(input)).toBe(true)
    expect(input.classList.contains('is_Input')).toBe(true)
    const style = getComputedStyle(input)
    expect(style.borderTopWidth).toBe('1px')
    // The scrollable body must contain the 2px focus outline and its 1px offset.
    expect(parseFloat(style.marginLeft)).toBeGreaterThanOrEqual(3)
    expect(parseFloat(style.marginRight)).toBeGreaterThanOrEqual(3)
  }
  tree.unmount()
})
