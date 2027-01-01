import type { TextInputInstance } from '../../../styling/types/native/index.js';
type NativeEditor = {
    focus(binding: string): void;
    blur(binding: string): void;
    setSelection(binding: string, start: number, end: number): void;
    getNativeRef: TextInputInstance['getNativeRef'];
};
export declare function useEditorDismissal(binding: string): {
    field: import("react").RefObject<NativeEditor | null>;
    blur: () => void;
    onFocus: () => void | undefined;
    onBlur: () => void | undefined;
};
export {};
//# sourceMappingURL=editor-dismissal.native.d.ts.map