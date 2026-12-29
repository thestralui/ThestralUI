import type { TargetKey } from '@thestralui/contracts/input/hardware-keys';
type Target = (host: unknown, axis: string, observe: boolean, onKey: (event: TargetKey) => void) => () => void;
type Listener = Parameters<Target>[3];
export declare function bindKeyboardTarget(useTarget: Target, useEvent: (listener: Listener) => Listener): Target;
export {};
//# sourceMappingURL=keyboardTarget.d.ts.map