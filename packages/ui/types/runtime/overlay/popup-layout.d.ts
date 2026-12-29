import type { ComponentRef, RefObject } from 'react';
type Frame = ComponentRef<'span'>;
export type PopupSize = {
    frame: Frame;
    maxHeight: string;
    maxWidth: string;
    appliedWidth?: string;
    appliedHeight?: string;
};
export declare let isPopupAnchor: (node: unknown) => node is NonNullable<ReturnType<Frame['querySelector']>>;
export declare let isPopupFrame: (node: unknown) => node is Frame;
export declare let popupChild: (floating: Frame) => Frame | undefined;
export declare let scheduleLayout: (callback: () => void) => () => void;
export declare let observePosition: <T extends Pick<Frame, 'addEventListener' | 'removeEventListener'>>(floating: Frame, update: () => void, registerReference: () => (() => void) | undefined, getAncestors: () => T[], isDomElement: (target: T) => boolean) => () => void;
export declare let restorePopupSize: (previous: PopupSize) => void;
export declare let applyPopupSize: (resizeState: RefObject<PopupSize | null>, frame: Frame, availableHeight: number, availableWidth: number) => void;
export declare let publishPopupSize: (frame: Frame, reference: {
    width: number;
    height: number;
}, availableWidth: number, availableHeight: number) => void;
export declare function bindRuntimeOverlayPopupLayout(host: {
    isPopupAnchor: typeof isPopupAnchor;
    isPopupFrame: typeof isPopupFrame;
    popupChild: typeof popupChild;
    scheduleLayout: typeof scheduleLayout;
    observePosition: typeof observePosition;
    restorePopupSize: typeof restorePopupSize;
    applyPopupSize: typeof applyPopupSize;
    publishPopupSize: typeof publishPopupSize;
}): void;
export {};
//# sourceMappingURL=popup-layout.d.ts.map