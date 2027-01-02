'use client'

import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isWeb } from '../../../runtime/environment'
import { AttachmentControl, fileLimit } from '../attachments'
import { acceptsType, mime, typeHint } from './file-picker.model'
import type { FilePickerProps } from './file-picker.types'

export function FilePicker(props: FilePickerProps) {
  const types = props.accept?.length ? props.accept.map(mime) : ['*/*']
  const limit = fileLimit(props.multiple, props.maxFiles)
  const choose = useLeafMessage('file.choose', 'Choose files')
  const drop = useLeafMessage('file.drop', 'Drop files here or choose files')
  return (
    <AttachmentControl
      settings={props}
      request={{ types, limit }}
      types={types}
      accepts={(asset) => acceptsType(types, asset.mimeType)}
      hint={types.includes('*/*') ? undefined : types.map(typeHint).join(', ')}
      drop={isWeb && props.dropZone !== false ? drop : undefined}
      action={choose}
      adapter="thestralui/file-picker/expo"
    />
  )
}
