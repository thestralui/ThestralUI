'use client'

import { FilePicker as Root } from '@thestralui/ui/components/media/file-picker/index'
import { withFiles } from '../setup/integrations/files'

export const FilePicker: typeof Root = /* @__PURE__ */ withFiles(Root)
export type * from '@thestralui/ui/components/media/file-picker/index'
