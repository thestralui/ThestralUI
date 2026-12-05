import type { ReactElement } from 'react';
export type NativeControlTarget = {
    minimum: number;
    minimumFrame?: {
        minHeight: number;
        minWidth: number;
    };
    host?: {
        render: ReactElement;
    };
};
export declare const nativeControlTarget: NativeControlTarget;
//# sourceMappingURL=nativeControlTarget.d.ts.map