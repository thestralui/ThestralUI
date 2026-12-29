export declare function scheduleLayout(callback: () => void): () => void;
type PopupAnchor = NonNullable<ReturnType<PopupSize['frame']['querySelector']>>;
export declare function isPopupAnchor(node: unknown): node is PopupAnchor;
export declare function isPopupFrame(node: unknown): node is PopupSize['frame'];
export declare function popupChild(floating: PopupSize['frame']): PopupSize['frame'] | undefined;
export declare function observePosition<T extends Pick<HTMLDivElement, 'addEventListener' | 'removeEventListener'>>(floating: NonNullable<ParentNode['parentElement']>, update: () => void, registerReference: () => (() => void) | undefined, getAncestors: () => T[], isDomElement: (target: T) => boolean): () => void;
export type PopupSize = {
    frame: NonNullable<ParentNode['parentElement']>;
    maxHeight: string;
    maxWidth: string;
    appliedWidth?: string;
    appliedHeight?: string;
};
export declare function restorePopupSize(previous: PopupSize): void;
export declare function applyPopupSize(resizeState: {
    current: PopupSize | null;
}, frame: PopupSize['frame'], availableHeight: number, availableWidth: number): void;
export declare function publishPopupSize(frame: PopupSize['frame'], reference: {
    width: number;
    height: number;
}, availableWidth: number, availableHeight: number): void;
export {};
//# sourceMappingURL=positionObserver.d.ts.map