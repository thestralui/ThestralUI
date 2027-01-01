import type { RichCommand } from '@thestralui/contracts/input/rich-text';
import type { TypographyRole } from '../../../styling/typography/typographyTokens.js';
import type { Edit, Named, Value } from '../../control.types.js';
export type RichTextLabels = Partial<Record<RichCommand | 'toolbar' | 'url' | 'apply' | 'remove' | 'cancel' | 'invalidLink', string>>;
export type RichTextEditorProps = Edit & Value<string> & {
    placeholder?: string;
    /** Translate the toolbar and the link editor. */
    labels?: RichTextLabels;
};
export type RichTextViewerProps = Named & {
    /** A fragment of HTML. Unsupported elements and unsafe links are removed. */
    value: string;
    typographyRole?: TypographyRole;
};
//# sourceMappingURL=rich-text.types.d.ts.map