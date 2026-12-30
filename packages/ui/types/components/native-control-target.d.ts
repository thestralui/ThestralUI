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
//# sourceMappingURL=native-control-target.d.ts.map