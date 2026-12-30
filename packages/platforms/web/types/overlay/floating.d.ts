import type { Point } from '@thestralui/core/geometry/placement';
import type { SyntheticEvent } from 'react';
export declare function getDocument(node: Element | null | undefined): Document | undefined;
export declare function contains(parent?: Element | null, child?: Element | null): boolean;
export declare function getTarget(event: Event): EventTarget | null;
export declare function activeElement(doc: Document | undefined): Element | null;
export declare function isHTMLElement(value: unknown): value is HTMLElement;
export declare function isElement(value: unknown): value is Element;
export declare function isTypeableElement(element: unknown): boolean;
export declare function isTypeableCombobox(element: Element | null): boolean;
export declare function isSafari(): boolean;
export declare function isMac(): boolean;
export declare function matchesFocusVisible(element: Element | null): boolean;
export declare function isMouseLikePointerType(pointerType: string | undefined, strict?: boolean): boolean;
export declare function clearTimeoutIfSet(timeoutRef: {
    current: number | ReturnType<typeof setTimeout>;
}): void;
export declare function stopEvent(event: Event | SyntheticEvent): void;
export declare function isVirtualClick(event: MouseEvent | PointerEvent): boolean;
export declare function isVirtualPointerEvent(event: PointerEvent): boolean;
export declare function enqueueFocus(el: HTMLElement, options?: {
    preventScroll?: boolean;
    sync?: boolean;
}): void;
export declare function blockOutsidePointerEvents(body: HTMLElement, reference: HTMLElement | SVGSVGElement, floating: HTMLElement): () => void;
export declare function observeMouseMove(doc: Document, listener: (event: MouseEvent) => void): () => void;
type MouseListener = (event: MouseEvent) => void;
export declare function observeHover(reference: HTMLElement, floating: HTMLElement | null, handlers: {
    open: boolean;
    move: boolean;
    onScrollMouseLeave: MouseListener;
    onReferenceMouseMove: MouseListener;
    onReferenceMouseEnter: MouseListener;
    onReferenceMouseLeave: MouseListener;
    onFloatingMouseEnter: MouseListener;
    onFloatingMouseLeave: MouseListener;
}): () => void;
export declare function observePopupFocus(reference: Element | null, onBlur: () => void, onModality: (keyboard: boolean) => void): (() => void) | undefined;
export declare function isMacSafari(): boolean;
export declare function measurePopup(reference: Element, popup: Element): {
    refRect: DOMRect;
    rect: DOMRect;
};
export declare function observeWheel(el: HTMLElement, listener: (event: WheelEvent) => void, ready: (top: number) => void): () => void;
export declare function debugDrawPolygon(doc: Document, polygon: Point[], trough: Point[], cursor: Point, anchor: Point): void;
export declare function debugClear(doc: Document): void;
export {};
//# sourceMappingURL=floating.d.ts.map