import type { TargetKey } from '../contracts/hardware-keys.js';
type Target = (host: unknown, axis: string, observe: boolean, onKey: (event: TargetKey) => void) => () => void;
type Listener = Parameters<Target>[3];
export declare function bindKeyboardTarget(useTarget: Target, useEvent: (listener: Listener) => Listener): Target;
export {};
//# sourceMappingURL=keyboardTargetPolicy.d.ts.map