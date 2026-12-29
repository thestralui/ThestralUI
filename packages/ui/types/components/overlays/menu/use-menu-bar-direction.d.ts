import { type ThestralUIElement } from '../../../styling/types/types.js';
import { type Ref } from 'react';
type Direction = 'ltr' | 'rtl';
export declare function useMenuBarDirection(localDir: Direction | undefined, forwardedRef?: Ref<ThestralUIElement>): {
    dir: "ltr" | "rtl";
    frameProps: {
        dir: ("ltr" | "rtl") | undefined;
        ref: (node: unknown) => (() => void) | undefined;
    };
};
export {};
//# sourceMappingURL=use-menu-bar-direction.d.ts.map