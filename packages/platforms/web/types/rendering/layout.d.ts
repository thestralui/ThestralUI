import type { LayoutEvent, LayoutObserver, LayoutValue } from '@thestralui/contracts/rendering/layout';
type ObservedNode = IntersectionObserverEntry['target'];
type LayoutNode = NonNullable<ObservedNode['parentElement']>;
type LayoutDocument = LayoutNode['ownerDocument'];
interface BrowserLayout extends LayoutObserver {
    enable(page: LayoutDocument | undefined): void;
    registerLayoutNode(node: LayoutNode, onChange: () => void, disableKey?: string): () => void;
}
export declare function createBrowserLayout(pretransformDimensionsEnabled: () => boolean): BrowserLayout;
export declare const getBoundingClientRectAsync: (node: LayoutNode | null) => Promise<DOMRectReadOnly | false>;
export declare const getLayoutEvent: (pretransformDimensionsEnabled: () => boolean, nodeRect: DOMRectReadOnly, parentRect: DOMRectReadOnly, node?: LayoutNode) => LayoutEvent;
export declare const measureBrowserNode: (pretransformDimensionsEnabled: () => boolean, node: LayoutNode, relativeTo?: LayoutNode | null) => Promise<null | LayoutValue>;
export {};
//# sourceMappingURL=layout.d.ts.map