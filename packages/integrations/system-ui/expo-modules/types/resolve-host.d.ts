import type { ComponentType } from 'react';
import type { NativeControl } from '@thestralui/core/controls/decide';
type Registration = {
    module: string;
    view?: string;
};
type Control = {
    kind: 'web';
} | {
    kind: 'unavailable';
} | ({
    kind: 'drawn';
    reason: string;
} & Registration) | ({
    kind: 'native';
} & Registration);
export interface ControlHosts {
    controlHost<Props = any>(name: NativeControl): ComponentType<Props> | null;
    selectTriggerHost<Props = any>(): ComponentType<Props> | null;
}
export declare function createControlHosts({ guardDrawnControl, nativeControlFailure, resolveControl, validateNativeControls, }: {
    guardDrawnControl(name: NativeControl, reason: string): boolean;
    nativeControlFailure(name: NativeControl, reason: string): void;
    resolveControl(name: NativeControl): Control;
    validateNativeControls(names: readonly NativeControl[]): boolean;
}): ControlHosts;
export {};
//# sourceMappingURL=resolve-host.d.ts.map