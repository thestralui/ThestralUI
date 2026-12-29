import type { NativeStyleEngine, NativeStyleEngineLinkHandle, NativeStyleThemeMapping, NativeViewStateUpdate } from '@thestralui/contracts/styling/mounted-styles';
export type { NativeStyleEngineLinkHandle, NativeStyleThemeMapping };
export interface NativeStyleLinkState {
    mapping: NativeStyleThemeMapping;
    scopeId: string;
    stateName: string;
    theme: Record<string, unknown>;
}
export declare let getNativeStyleEngine: () => NativeStyleEngine | null;
export declare let nativeStyleMountMode: () => 'discover' | 'ref';
export declare let captureNativeStyleRoot: (node: unknown) => void;
export declare let createNativeStyleLinkState: (mapping: NativeStyleThemeMapping, scopeId: string, stateName: string, theme: Record<string, unknown>) => NativeStyleLinkState;
export declare let registerNativeStyle: (style: object, state: NativeStyleLinkState) => void;
export declare let linkNativeStyleHost: (host: unknown, state: NativeStyleLinkState) => void;
export declare let updateNativeStyleLink: (ref: {
    nativeLink?: NativeStyleEngineLinkHandle | null;
    nativeStyleUpdate?: unknown;
    nativePushedKeys?: Set<string>;
    nativeHost?: unknown;
    nativeResync?: () => void;
}, host: unknown) => void;
export declare let queueNativeViewState: (entry: NativeViewStateUpdate) => void;
export declare let supersedeNativeViewStates: (id: number) => void;
export declare let updateNativeStyleScope: (scopeId: string, stateName: string, theme: object) => void;
export declare let removeNativeStyleScope: (scopeId: string) => void;
export declare let resolveNativeStyleMapping: (mapping: NativeStyleThemeMapping, stateName: string, theme: Record<string, unknown>) => Record<string, unknown>;
export declare let normalizeNativeStyle: (style: Record<string, unknown>, reset?: boolean) => Record<string, unknown>;
export declare let nativeTextInputColorProps: Readonly<Record<string, string>>;
export declare function bindNativeStyleEngine(host: {
    getNativeStyleEngine: typeof getNativeStyleEngine;
    nativeStyleMountMode: typeof nativeStyleMountMode;
    captureNativeStyleRoot: typeof captureNativeStyleRoot;
    createNativeStyleLinkState: typeof createNativeStyleLinkState;
    registerNativeStyle: typeof registerNativeStyle;
    linkNativeStyleHost: typeof linkNativeStyleHost;
    updateNativeStyleLink: typeof updateNativeStyleLink;
    queueNativeViewState: typeof queueNativeViewState;
    supersedeNativeViewStates: typeof supersedeNativeViewStates;
    updateNativeStyleScope: typeof updateNativeStyleScope;
    removeNativeStyleScope: typeof removeNativeStyleScope;
    resolveNativeStyleMapping: typeof resolveNativeStyleMapping;
    normalizeNativeStyle: typeof normalizeNativeStyle;
    nativeTextInputColorProps: typeof nativeTextInputColorProps;
}): void;
//# sourceMappingURL=nativeStyleEngine.d.ts.map