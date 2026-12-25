export declare const WebPortalContext: import("react").Context<{
    allPortalHosts: Map<string, HTMLElement>;
    portalListeners: Record<string, Set<Function>>;
    rootHostName: string;
}>;
export declare const PortalRootContext: import("react").Context<string>;
declare function useNativeHostName(name?: string): string;
export declare const usePortalHostName: typeof useNativeHostName;
export declare const PortalRendererContext: import("react").Context<boolean | undefined>;
export declare const ManagedHostsContext: import("react").Context<{
    names: ReadonlySet<string>;
    modalCounts: ReadonlyMap<string, number>;
    markModal(name: string): () => void;
    register(name: string): () => void;
} | null>;
export {};
//# sourceMappingURL=portalRoot.d.ts.map