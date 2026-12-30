import type { TargetKey } from '@thestralui/contracts/input/hardware-keys';
export declare let useKeyboardTarget: (host: unknown, axis: string, observe: boolean, onKey: (event: TargetKey) => void) => () => void;
export declare function bindRuntimeOverlayKeyboard(host: {
    useKeyboardTarget: typeof useKeyboardTarget;
}): void;
//# sourceMappingURL=keyboard.d.ts.map