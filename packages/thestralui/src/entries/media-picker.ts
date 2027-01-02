'use client'

import { MediaPicker as Root } from '@thestralui/ui/components/media/media-picker/index'
import { withFiles } from '../setup/integrations/files'

export const MediaPicker: typeof Root = /* @__PURE__ */ withFiles(Root)
export type * from '@thestralui/ui/components/media/media-picker/index'
