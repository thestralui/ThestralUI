import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls';
import type { TargetKey } from '@thestralui/contracts/input/hardware-keys';
interface KeyboardTargets {
    registerKeyboardTarget?(tag: number, binding: number, axis: string, observe: boolean): Promise<void>;
    releaseKeyboardTarget(binding: number): void;
    focusKeyboardTarget(binding: number): void;
    addListener(name: 'onKeyboardTarget', listener: (event: TargetKey & {
        binding: number;
    }) => void): {
        remove(): void;
    };
}
export declare function useNativeKeyboardTarget(bridge: KeyboardTargets | undefined, findNodeHandle: (node: unknown) => number | null | undefined, host: unknown, axis: string, observe: boolean, invoke: (event: TargetKey) => void, owner: BridgeOwner): () => void;
export {};
//# sourceMappingURL=keyboard-target.d.ts.map