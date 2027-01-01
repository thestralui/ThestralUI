import { parseDocument } from '@thestralui/enriched-html/document'
import { createRichTextViewer } from '@thestralui/ui/components/forms/rich-text/viewer'

export const RichTextViewer = /* @__PURE__ */ createRichTextViewer(parseDocument)
export type { RichTextViewerProps } from '@thestralui/ui/components/forms/rich-text/rich-text.types'
