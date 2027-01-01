import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { act } from '@testing-library/react'
import { Field, Form } from 'thestralui'
import { MediaPicker, type PickedAsset } from 'thestralui/media-picker'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

const video: PickedAsset = {
  id: 'clip',
  kind: 'video',
  source: 'device',
  mimeType: null,
  bytes: 0,
  name: 'سفر.mp4',
  durationMs: 71000,
  uri: 'file:///clip.mp4',
}
const photo: PickedAsset = {
  id: 'photo',
  kind: 'image',
  source: 'device',
  mimeType: 'image/heic',
  bytes: null,
  name: '',
  uri: 'file:///portrait.heic',
}

test('shows accepted media and removes only the selected ID', async () => {
  const change = vi.fn()
  const choose = vi.fn().mockResolvedValue({ status: 'picked', assets: [video, photo] })
  const view = render(
    wrap(
      <MediaPicker
        label="Journal"
        multiple
        choose={choose}
        maxFiles={300}
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        onValueChange={change}
      />
    )
  )
  await act(async () => {
    fireEvent.click(view.getByRole('button', { name: 'Journal' }))
  })
  expect(choose).toHaveBeenCalledExactlyOnceWith({ kind: 'both', limit: 100 })
  expect(change).toHaveBeenCalledExactlyOnceWith([video, photo])
  expect(view.getByText('٠١:١١')).toBeVisible()
  expect(view.container.querySelector('img')).toHaveAttribute(
    'src',
    photo.source === 'device' ? photo.uri : ''
  )
  fireEvent.click(view.getByRole('button', { name: /Remove .*سفر/ }))
  expect(change).toHaveBeenLastCalledWith([photo])
  expect(view.getByText(/File ١/)).toBeVisible()
})

test('keeps the old Field value on denial or owner refusal', async () => {
  const choose = vi
    .fn()
    .mockResolvedValueOnce({ status: 'error', error: { code: 'denied' } })
    .mockResolvedValueOnce({ status: 'picked', assets: [photo] })
  const submit = vi.fn(),
    change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="clip">
          <MediaPicker
            label="Clip"
            native
            choose={choose}
            onValueChange={change}
            value={[video]}
          />
        </Field>
      </Form>
    )
  )
  const open = () =>
    act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Clip' }))
    })
  await open()
  expect(view.getAllByText('Access denied').length).toBeGreaterThan(0)
  expect(change).not.toHaveBeenCalled()
  await open()
  expect(change).toHaveBeenCalledExactlyOnceWith([photo])
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ clip: [video] }, expect.anything())
})

test('rejects an entire mixed batch when limited to photos and keeps read-only previews', async () => {
  const error = vi.fn()
  const scene = (readOnly: boolean) =>
    wrap(
      <MediaPicker
        label="Portrait"
        multiple
        defaultValue={[photo]}
        readOnly={readOnly}
        kind="image"
        choose={async () => ({ status: 'picked', assets: [photo, video] })}
        onError={error}
      />
    )
  const view = render(scene(false))
  await act(async () => {
    fireEvent.click(view.getByRole('button', { name: 'Portrait' }))
  })
  expect(error).toHaveBeenCalledExactlyOnceWith({ code: 'type', name: video.name })
  view.rerender(scene(true))
  expect(view.container.querySelector('img')).toBeVisible()
  expect(view.queryByRole('button')).toBeNull()
})
