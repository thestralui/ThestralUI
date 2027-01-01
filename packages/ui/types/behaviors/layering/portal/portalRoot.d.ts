export declare const WebPortalContext: import("react").Context<{
    allPortalHosts: Map<string, HTMLSpanElement>;
    portalListeners: Record<string, Set<Function>>;
    rootHostName: string;
    hostHistory: Map<string, Set<HTMLSpanElement>>;
}>;
export declare const PortalRootContext: import("react").Context<string>;
declare function useNativeHostName(name?: string): string;
export declare const usePortalHostName: typeof useNativeHostName;
export declare const NativePortalFrame: import("react").Context<string | null>;
export declare const PortalRendererContext: import("react").Context<boolean | undefined>;
export declare const ManagedHostsContext: import("react").Context<{
    owners: ReadonlyMap<string, readonly {
        id: string;
        managed: boolean;
    }[]>;
    isRoot: boolean;
    modalCounts?: ReadonlyMap<string, number>;
    markModal?(name: string): () => void;
    register(name: string, id: string, managed: boolean): () => void;
} | null>;
export {};
//# sourceMappingURL=portalRoot.d.ts.map