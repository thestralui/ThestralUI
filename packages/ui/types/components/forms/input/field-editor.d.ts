import { type ComponentProps, type ComponentType, type ReactElement } from 'react';
import type { Input } from './input.parts.js';
export type FieldEditorProps = {
    editor: ReactElement<ComponentProps<typeof Input>>;
};
export declare const FieldEditorContext: import("react").Context<ComponentType<FieldEditorProps> | null>;
export declare function useFieldEditor(editor: FieldEditorProps['editor']): import("react").JSX.Element;
//# sourceMappingURL=field-editor.d.ts.map