export declare function trapFocus<Host extends ParentNode>(container: Host, lastFocused: {
    current: Host | null;
}, recoverOnEnable: boolean, owns: (scope: Host, node: Host | null) => boolean, read: () => Host | null, hidden: (node: Host) => boolean, recoverFocus: () => void): () => void;
export declare function suppressFocus(container: ParentNode, read: () => HTMLOrSVGElement | null): () => void;
//# sourceMappingURL=trapFocus.d.ts.map