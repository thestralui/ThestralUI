import type { Focusable } from '@thestralui/contracts/overlay/focus';
export declare function createFocusRegistry(): {
    registerFocusable: (id: string, input: Focusable) => () => void;
    unregisterFocusable: (id: string) => void;
    focusFocusable: (id: string, select?: boolean) => void;
    dispose: () => void;
    createHost: () => {
        registerFocusable: (id: string, input: Focusable) => () => void;
        unregisterFocusable: (id: string) => void;
        focusFocusable: (id: string, select?: boolean) => void;
        dispose: () => void;
    };
};
//# sourceMappingURL=focus-registry.d.ts.map