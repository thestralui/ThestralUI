import type { MediaRequest } from '@thestralui/contracts/input/files'
import type { AttachmentProps } from '../attachments/asset.types'

export type MediaPickerProps = AttachmentProps<MediaRequest> & {
  kind?: MediaRequest['kind']
}
export type { MediaRequest }
