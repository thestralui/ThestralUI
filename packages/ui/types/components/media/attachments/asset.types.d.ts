import type { Choose, PickError, PickedAsset } from '@thestralui/contracts/input/files';
import type { Edit, Value } from '../../control.types.js';
export type { Choose, PickError, PickedAsset, PickResult, } from '@thestralui/contracts/input/files';
export type AttachmentProps<R> = Edit & Value<readonly PickedAsset[]> & {
    /** Provide a device adapter. On web this overrides the browser picker. */
    choose?: Choose<R>;
    multiple?: boolean;
    maxFiles?: number;
    maxBytesPerFile?: number;
    onCancel?: () => void;
    onError?: (error: PickError) => void;
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
//# sourceMappingURL=asset.types.d.ts.map