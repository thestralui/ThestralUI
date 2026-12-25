type CreatePortal = (children: import('react').ReactNode, containerTag: number, key?: string | null) => import('react').ReactPortal;
export type PortalRenderer = {
    createPortal: CreatePortal;
    default?: {
        createPortal: CreatePortal;
    };
};
export {};
//# sourceMappingURL=portalRendererTypes.d.ts.map