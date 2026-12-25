export declare const WebPortalContext: import("react").Context<{
    allPortalHosts: Map<string, HTMLElement>;
    portalListeners: Record<string, Set<Function>>;
    rootHostName: string;
}>;
export declare const PortalRootContext: import("react").Context<string>;
declare function useNativeHostName(name?: string): string;
export declare const usePortalHostName: typeof useNativeHostName;
export {};
//# sourceMappingURL=portalRoot.d.ts.map