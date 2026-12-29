import { type NativeRegistry } from './engine.native.js';
import type { ViewSlots } from './types.js';
export type { LinkHandle, RegistryStats, Unlink, ViewSlots, ViewStateSnapshot, ViewStateUpdate, } from './types.js';
export { ROOT_SCOPE, getMirroredStateName } from './mirror.js';
export declare const isAvailable: NativeRegistry['isAvailable'];
export declare const processStyleColors: NativeRegistry['processStyleColors'];
export declare const link: NativeRegistry['link'];
export declare const linkTables: NativeRegistry['linkTables'];
export declare const unlink: NativeRegistry['unlink'];
export declare const applyViewStates: NativeRegistry['applyViewStates'];
export declare const setTableState: NativeRegistry['setTableState'];
export declare const getViewState: NativeRegistry['getViewState'];
export declare const getStats: NativeRegistry['getStats'];
/**
 * Set the active state name (e.g. theme name) for a scope and commit the
 * update natively. The JS mirror updates first so any concurrent React
 * render paints the same styles the engine commits.
 */
export declare function setStateName(stateName: string, scopeId?: string): void;
export declare function removeScope(scopeId: string): void;
/** Resolve the props a view should render right now, mirror-consistent. */
export declare function resolveSlots(slots: ViewSlots, scopeId?: string): Record<string, unknown>;
//# sourceMappingURL=index.native.d.ts.map