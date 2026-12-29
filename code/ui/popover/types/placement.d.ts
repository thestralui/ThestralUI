type Host = NonNullable<ParentNode['parentElement']>;
type Viewport = NonNullable<Host['ownerDocument']['defaultView']>;
export declare function externalAnchor(doc: Host['ownerDocument'], id: string | undefined): Host | null | undefined;
export declare function readViewport(view: Viewport): {
    height: number;
    width: number;
    top: number;
    left: number;
    bottom: number;
};
export declare function isRightToLeft(view: Viewport, trigger: Host | null): boolean;
export declare function readAnchor(trigger: Host | null): DOMRect | undefined;
export declare function readPanelHeight(panel: Host | null): number;
export declare function observePlacement(view: Viewport, trigger: Host | null, panel: Host | null, layout: () => void): () => void;
export {};
//# sourceMappingURL=placement.d.ts.map