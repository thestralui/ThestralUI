import type { AttachmentProps, PickedAsset } from './asset.types.js';
type ControlProps<R> = {
    settings: AttachmentProps<R>;
    request: R;
    types: readonly string[];
    accepts: (asset: PickedAsset) => boolean;
    action: string;
    replace?: string;
    hint?: string;
    drop?: string;
    adapter: string;
    preview?: (asset: PickedAsset) => React.ReactNode;
};
export declare function AttachmentControl<R extends {
    limit: number;
}>({ settings: props, request, types, accepts, action, replace, hint, drop, adapter, preview, }: ControlProps<R>): import("react").JSX.Element;
export {};
//# sourceMappingURL=attachment-control.d.ts.map