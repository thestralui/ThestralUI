import type { Backdrop } from './contracts/effects.js';
export declare const regularBlur: string;
export declare const clearBlur = "blur(8px) saturate(1.25)";
export declare function glassEffects(read: () => {
    matchMedia: (query: string) => MediaQueryList;
} | undefined): Backdrop;
//# sourceMappingURL=glassEffects.d.ts.map