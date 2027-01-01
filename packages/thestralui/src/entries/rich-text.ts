import { RichHost } from '@thestralui/enriched-html'
import { parseDocument, safeLink } from '@thestralui/enriched-html/document'
import { createRichTextEditor } from '@thestralui/ui/components/forms/rich-text/editor'
import { EditorFrame } from '../setup/integrations/rich-text'

export const RichTextEditor = /* @__PURE__ */ createRichTextEditor({
  Host: RichHost,
  frame: EditorFrame,
  parse: parseDocument,
  safeLink,
})
export type {
  RichTextEditorProps,
  RichTextLabels,
} from '@thestralui/ui/components/forms/rich-text/rich-text.types'
export { RichTextViewer, type RichTextViewerProps } from './rich-text/viewer'
