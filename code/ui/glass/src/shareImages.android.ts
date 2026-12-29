import type { ShareOption, ShareRequest } from './presentationTypes'
import {
  shareImages as share,
  type AttachmentRequest,
  type OpenAttachments,
} from './imageAttachments'

async function openAttachments(options: AttachmentRequest) {
  let transport: { open: OpenAttachments }
  try {
    transport = require('react-native-share').default
  } catch {
    throw new Error(
      'Sharing image attachments on Android requires react-native-share in the app build.'
    )
  }
  return transport.open(options)
}

export function shareImages(
  request: ShareRequest,
  open: OpenAttachments = openAttachments
): ShareOption[] {
  return share(request, open)
}
