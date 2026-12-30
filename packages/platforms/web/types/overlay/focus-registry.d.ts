import type { Focusable } from '@thestralui/contracts/overlay/focus';
export declare const registerFocusable: (id: string, input: Focusable) => () => void;
export declare const unregisterFocusable: (id: string) => void;
export declare const focusFocusable: (_id: string, _select?: boolean) => void;
//# sourceMappingURL=focus-registry.d.ts.map