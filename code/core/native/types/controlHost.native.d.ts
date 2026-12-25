import { type NativeControl } from "@thestralui/constants";
import type { ComponentType } from "react";
/** Resolve a linked view once, at initialization of the requested native control. */
export declare function controlHost<Props = any>(name: NativeControl): ComponentType<Props> | null;
export declare function selectTriggerHost<Props = any>(): ComponentType<Props> | null;

//# sourceMappingURL=controlHost.native.d.ts.map