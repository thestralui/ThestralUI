import type { Choose, MediaRequest, PickResult } from '@thestralui/contracts/input/files';
export declare const choosePhoto: Choose<MediaRequest> | undefined;
export declare function recoverPhoto(_requestId: string | null): Promise<{
    requestId: string;
    result: PickResult;
} | null>;
//# sourceMappingURL=expo.d.ts.map