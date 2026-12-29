import type { ShareOption, ShareRequest } from '../../../../contracts/src/device/share'

export type AttachmentRequest = {
  title?: string
  message?: string
  urls: string[]
  type: string
  useInternalStorage: boolean
  failOnCancel: boolean
  excludedActivityTypes?: string[]
}

export type OpenAttachments = (options: AttachmentRequest) => Promise<{
  success: boolean
  dismissedAction?: boolean
}>

export function shareImages(request: ShareRequest, open: OpenAttachments): ShareOption[] {
  const images = request.items.flatMap((item) =>
    item.type === 'image' ? [item.value] : []
  )
  return [
    {
      id: 'share-items',
      label: request.shareLabel ?? 'Share',
      async run() {
        if (
          images.some(
            (uri) =>
              !uri.startsWith('file://') && !/^data:image\/[\w.+-]+;base64,/i.test(uri)
          )
        ) {
          throw new Error(
            'Use a local file URL or an image data URL for Android sharing.'
          )
        }
        const text = request.items
          .filter((item) => item.type !== 'image')
          .map((item) => item.value)
        const result = await open({
          title: request.title,
          message: text.length ? text.join('\n') : undefined,
          urls: images,
          type: 'image/*',
          useInternalStorage: true,
          failOnCancel: false,
          excludedActivityTypes: request.excludedActivityTypes?.slice(),
        })
        return {
          completed: result.success && !result.dismissedAction,
          activityType: null,
        }
      },
    },
  ]
}
