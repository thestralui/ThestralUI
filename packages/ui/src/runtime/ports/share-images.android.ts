import type {
  ShareOption,
  ShareRequest,
  OpenAttachments,
} from '@thestralui/contracts/device/share'

export let shareImages: (request: ShareRequest, open: OpenAttachments) => ShareOption[]

export function bindShareImagesAndroid(host: { shareImages: typeof shareImages }) {
  ;({ shareImages } = host)
}
