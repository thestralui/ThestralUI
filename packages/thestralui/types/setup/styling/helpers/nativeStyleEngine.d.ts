import type { NativeViewStateUpdate, NativeStyleEngineLinkHandle, NativeStyleThemeMapping, NativeStyleEngine } from '@thestralui/contracts/styling/mounted-styles';
export type { NativeStyleEngineLinkHandle, NativeViewStateUpdate, NativeStyleEngineSlots, NativeStyleThemeMapping, NativeStyleEngine, } from '@thestralui/contracts/styling/mounted-styles';
export { normalizeNativeStyle, nativeTextInputColorProps } from './mounted-styles.js';
export declare function setNativeStyleEngine(next: NativeStyleEngine | null): void;
export declare function configureNativeStyleEngine(nextEnabled: boolean): void;
export declare function getNativeStyleEngine(): NativeStyleEngine | null;
export declare function updateNativeStyleScope(scopeId: string, stateName: string, theme: object): void;
export declare function removeNativeStyleScope(scopeId: string): void;
export declare function resolveNativeStyleMapping(mapping: NativeStyleThemeMapping, stateName: string, theme: Record<string, unknown>): Record<string, unknown>;
/**
 * what a host rendered: one mapping under one scope state. every host of a
 * compiled component that rendered that state shares one record, so a mount
 * allocates nothing to link
 */
export interface NativeStyleLinkState {
    mapping: NativeStyleThemeMapping;
    scopeId: string;
    stateName: string;
    theme: Record<string, unknown>;
}
export declare function createNativeStyleLinkState(mapping: NativeStyleThemeMapping, scopeId: string, stateName: string, theme: Record<string, unknown>): NativeStyleLinkState;
export declare function registerNativeStyle(style: object, state: NativeStyleLinkState): void;
/** true once a host ref has captured a react root that is still mounted */
export declare function nativeStyleMountMode(): 'discover' | 'ref';
/** records the react root from a host ref, when the instance carries a fiber */
export declare function captureNativeStyleRoot(node: unknown): void;
/** links every pending view in one engine call */
export declare function flushNativeStyleLinks(): void;
/** records a mounted host for linking. a host attaching twice links once */
export declare function linkNativeStyleHost(host: unknown, state: NativeStyleLinkState): void;
/** memo-generation and live-owner sizes for development diagnostics and probes */
export declare const getNativeStyleEngineCacheStats: () => {
    mappings: number;
    activeMappings: number;
    states: number;
};
/** Instrumentation for benchmarks and parity tests, called after each native flush. */
export declare function setNativeStyleEngineFlushListener(cb: ((entries: NativeViewStateUpdate[]) => void) | null): void;
export declare function queueNativeViewState(entry: NativeViewStateUpdate): void;
export declare function supersedeNativeViewStates(id: number): void;
/**
 * Host-ref hook for createComponent: links eligible mounted hosts to the
 * engine, unlinks on detach. `nativeStyleUpdate` presence is the per-render
 * eligibility signal; a host that mounts ineligible simply never links.
 */
export declare function updateNativeStyleLink(ref: {
    nativeLink?: NativeStyleEngineLinkHandle | null;
    nativeStyleUpdate?: unknown;
    nativePushedKeys?: Set<string>;
    nativeHost?: unknown;
    nativeResync?: () => void;
}, host: unknown): void;
//# sourceMappingURL=nativeStyleEngine.d.ts.map