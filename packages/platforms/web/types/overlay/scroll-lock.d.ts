import type { Layers } from '@thestralui/contracts/overlay/layers';
import { type RefObject } from 'react';
export declare const lockScroll: Layers<HTMLTemplateElement>['lockScroll'];
export declare function useDisableBodyScroll(enabled: boolean): {
    start: RefObject<HTMLTemplateElement | null>;
    end: RefObject<HTMLTemplateElement | null>;
};
//# sourceMappingURL=scroll-lock.d.ts.map