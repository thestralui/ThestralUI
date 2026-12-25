import type {
  AlertRequest,
  DialogResult,
  PresentationActions,
  PresentationTypography,
  ShareResult,
} from './presentationTypes'

export function getSystemPresentation(): PresentationActions | undefined {
  return undefined
}

import type { ShareOption, ShareRequest } from './presentationTypes'

export function getWindowAlert(
  _request: AlertRequest,
  _dark: boolean,
  _actionColor?: string,
  _typography?: PresentationTypography,
  _kind?: 'alert' | 'actionSheet'
): (() => Promise<DialogResult>) | undefined {
  return undefined
}

export function getDirectShare(
  _request: ShareRequest
): (() => Promise<ShareResult>) | undefined {
  return undefined
}

export function shareTextActions(_value: string) {
  return {}
}

function localImage(uri: string, name: string) {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i.exec(uri)
  if (!match) throw new Error('Web image sharing requires an image data URL.')
  const bytes = Uint8Array.from(atob(match[2]), (character) => character.charCodeAt(0))
  return new File([bytes], name, { type: match[1] })
}

export function shareOptions(
  request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>
): ShareOption[] {
  const options: ShareOption[] = []
  if (typeof navigator.share === 'function')
    options.push({
      id: 'share-items',
      label: request.shareLabel,
      async run() {
        const data: ShareData = { title: request.title }
        const text: string[] = []
        const files: File[] = []
        for (const item of request.items) {
          if (item.type === 'image')
            files.push(localImage(item.value, item.name ?? 'image'))
          else if (item.type === 'url' && !data.url) data.url = item.value
          else text.push(item.value)
        }
        if (files.length) data.files = files
        if (text.length) data.text = text.join('\n')
        try {
          await navigator.share(data)
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError')
            return { completed: false, activityType: null }
          throw error
        }
        return { completed: true, activityType: null }
      },
    })
  const copy = 'com.apple.UIKit.activity.CopyToPasteboard'
  if (
    navigator.clipboard?.writeText &&
    !request.items.some((item) => item.type === 'image') &&
    !request.excludedActivityTypes?.includes(copy)
  )
    options.push({
      id: 'copy-items',
      label: request.copyLabel,
      async run() {
        await navigator.clipboard.writeText(
          request.items.map((item) => item.value).join('\n')
        )
        return { completed: true, activityType: copy }
      },
    })
  return options
}
