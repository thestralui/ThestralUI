import { expect, test, vi } from 'vitest'
import { shareImages } from '../../packages/platforms/native/src/device/share-images'

test('Android sends local and inline image attachments separately from the URL and text in one chooser', async () => {
  const open = vi.fn().mockResolvedValue({ success: true })
  const [choice] = shareImages(
    {
      title: 'Saffron',
      shareLabel: 'Send',
      items: [
        { type: 'text', value: 'Visit Saffron' },
        { type: 'image', value: 'file:///cache/cover.png' },
        { type: 'url', value: 'outing://detail/venues-0' },
        { type: 'image', value: 'data:image/jpeg;base64,/9g=' },
      ],
      excludedActivityTypes: ['org.example.hidden'],
    },
    open
  )
  await expect(choice.run()).resolves.toEqual({ completed: true, activityType: null })
  expect(open).toHaveBeenCalledExactlyOnceWith({
    title: 'Saffron',
    message: 'Visit Saffron\nouting://detail/venues-0',
    urls: ['file:///cache/cover.png', 'data:image/jpeg;base64,/9g='],
    type: 'image/*',
    useInternalStorage: true,
    failOnCancel: false,
    excludedActivityTypes: ['org.example.hidden'],
  })
})

test('Android cancellation resolves without claiming an image transfer and an invalid attachment never opens a text chooser', async () => {
  const open = vi.fn().mockResolvedValue({ success: false, dismissedAction: true })
  const [choice] = shareImages(
    { items: [{ type: 'image', value: 'file:///cache/cover.jpg' }] },
    open
  )
  await expect(choice.run()).resolves.toEqual({ completed: false, activityType: null })
  const [invalid] = shareImages(
    { items: [{ type: 'image', value: 'not-an-image' }] },
    open
  )
  await expect(invalid.run()).rejects.toThrow('local file')
  expect(open).toHaveBeenCalledTimes(1)
})
