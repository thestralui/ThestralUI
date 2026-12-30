import { type ThestralUIElement } from '../../../styling/types/types.js';
import { type Ref } from 'react';
export declare function useProgressDirection<T>(direction: unknown, style: T, forwardedRef: Ref<ThestralUIElement> | undefined): {
    direction: "ltr" | "rtl";
    trackRef: (node: unknown) => (() => void) | undefined;
    style: T;
};
//# sourceMappingURL=progress-direction.d.ts.map