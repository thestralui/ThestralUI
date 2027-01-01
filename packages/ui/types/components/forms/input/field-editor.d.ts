import { type ComponentProps, type ReactElement } from 'react';
import type { Input } from './input.parts.js';
export type FieldEditor = ReactElement<ComponentProps<typeof Input>>;
export declare const FieldEditorContext: import("react").Context<((editor: FieldEditor) => ReactElement) | null>;
export declare function useFieldEditor(editor: FieldEditor): ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
//# sourceMappingURL=field-editor.d.ts.map