import type { NativeControl } from '@thestralui/core/controls/decide';
import { controlImplementations, type Peer } from './controlCatalogue.js';
import { type ControlCapabilities, type ControlPlatform, type Mobile, type Web } from './control-implementations.js';
export { controlImplementations };
export type { NativeControl } from '@thestralui/core/controls/decide';
export type { ControlCapabilities, ControlPlatform } from './control-implementations.js';
export declare function controlCapabilities(platform: ControlPlatform, osVersion: number | string, registry?: Record<string, any>, isPad?: boolean): ControlCapabilities;
type Runtime = {
    registry?: object;
    hosts?: object;
    capabilities: ControlCapabilities;
    viewExists?: (module: string, view: string) => boolean;
    reported: Set<string>;
    failure?: Error;
    listeners: Set<(failure: Error) => void>;
};
export declare function controlRuntime(): Runtime;
export declare function getNativeCapabilities(): ControlCapabilities;
/** A host application can route startup and later control failures to its error boundary. */
export declare function onNativeControlFailure(listener: (failure: Error) => void): () => void;
export declare function resolveControl(name: NativeControl, capabilities?: ControlCapabilities): Mobile<Peer> | Web;
export declare function nativeControlFailure(component: string, reason: string): void;
export declare function validateNativeControls(components?: readonly NativeControl[]): boolean;
//# sourceMappingURL=controlCapabilities.d.ts.map