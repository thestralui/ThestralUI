import type { Choose, MediaRequest, PickResult } from '@thestralui/contracts/input/files';
export declare const choosePhoto: Choose<MediaRequest>;
/** Call once on startup with the app's saved outstanding request, before launching another picker. */
export declare function recoverPhoto(requestId: string | null): Promise<{
    requestId: string;
    result: PickResult;
} | null>;
//# sourceMappingURL=expo.native.d.ts.map