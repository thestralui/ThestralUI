import type { AttachmentProps, PickedAsset, PickError, PickResult } from './asset.types.js';
type Target = {
    focus?(): void;
};
export declare function useChooser<R extends {
    limit: number;
}>(props: AttachmentProps<R>, request: R, accepts: (asset: PickedAsset) => boolean, policy: string): {
    field: {
        value: readonly PickedAsset[];
        setValue: (next: readonly PickedAsset[]) => void;
        controlRef: import("react").RefObject<Target | null>;
        groupProps: {
            'data-valid'?: '';
            'data-invalid'?: '';
            'data-touched'?: '';
            'data-dirty'?: '';
            'data-filled'?: '';
            'data-focused'?: '';
            'data-disabled'?: '';
            id: string | undefined;
            'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
            'aria-labelledby': string | undefined;
            'aria-describedby': string | undefined;
            'aria-label': string | undefined;
            accessibilityHint: undefined;
        } | {
            'data-valid'?: '';
            'data-invalid'?: '';
            'data-touched'?: '';
            'data-dirty'?: '';
            'data-filled'?: '';
            'data-focused'?: '';
            'data-disabled'?: '';
            id: string | undefined;
            'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
            'aria-labelledby': string | undefined;
            'aria-describedby': string | undefined;
            accessibilityLabel: string | undefined;
            accessibilityHint: string | undefined;
            accessibilityState: {
                disabled: true;
            } | undefined;
        };
        editorProps: {
            'data-valid'?: '';
            'data-invalid'?: '';
            'data-touched'?: '';
            'data-dirty'?: '';
            'data-filled'?: '';
            'data-focused'?: '';
            'data-disabled'?: '';
            id: string | undefined;
            'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
            'aria-labelledby': string | undefined;
            'aria-describedby': string | undefined;
            'aria-label': string | undefined;
            accessibilityHint: undefined;
            name: string | undefined;
            disabled: boolean;
            readOnly: boolean;
            required: boolean | undefined;
            onFocus: () => void;
            onBlur: () => void;
        } | {
            'data-valid'?: '';
            'data-invalid'?: '';
            'data-touched'?: '';
            'data-dirty'?: '';
            'data-filled'?: '';
            'data-focused'?: '';
            'data-disabled'?: '';
            id: string | undefined;
            'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
            'aria-labelledby': string | undefined;
            'aria-describedby': string | undefined;
            accessibilityLabel: string | undefined;
            accessibilityHint: string | undefined;
            accessibilityState: {
                disabled: true;
            } | undefined;
            name: string | undefined;
            disabled: boolean;
            readOnly: boolean;
            required: boolean | undefined;
            onFocus: () => void;
            onBlur: () => void;
        };
        onFocus: () => void;
        onBlur: () => void;
        disabled: boolean;
        readOnly: boolean;
        inField: boolean;
    };
    locked: boolean;
    pending: boolean;
    failure: PickError | undefined;
    announced: number | undefined;
    begin: (read: () => Promise<PickResult>) => boolean;
    remove: (id: string) => void;
};
export {};
//# sourceMappingURL=use-chooser.d.ts.map