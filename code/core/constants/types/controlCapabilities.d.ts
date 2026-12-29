import type { NativeControl } from "./controlDecisions.js";
import { type ControlCapabilities, type ControlPlatform, type Mobile, type Table, type Web } from "./controlHosts.js";
import { expoModules } from "./registry.js";
export type { NativeControl } from "./controlDecisions.js";
export type { ControlCapabilities, ControlPlatform } from "./controlHosts.js";
type Peer = (typeof expoModules)[keyof typeof expoModules];
export declare const controlImplementations: Readonly<Record<NativeControl, Table<Peer>>>;
export declare function controlCapabilities(platform: ControlPlatform, osVersion: number | string, registry?: Record<string, any>, isPad?: boolean): ControlCapabilities;
export declare function getNativeCapabilities(): ControlCapabilities;
/** A host application can route startup and later control failures to its error boundary. */
export declare function onNativeControlFailure(listener: (failure: Error) => void): () => void;
export declare function resolveControl(name: NativeControl, capabilities?: ControlCapabilities): Mobile<Peer> | Web;
export declare function nativeControlFailure(component: string, reason: string): void;
export declare function validateNativeControls(components?: readonly NativeControl[]): boolean;

//# sourceMappingURL=controlCapabilities.d.ts.map