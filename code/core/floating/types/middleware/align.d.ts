import { type Middleware } from '../Floating.js';
export interface InnerProps {
    listRef: React.RefObject<Array<HTMLElement | null>>;
    index: number | null;
    offset?: number;
    overflowRef: React.RefObject<any>;
    onFallbackChange?: null | ((fallback: boolean) => void);
    padding?: number;
    minItemsVisible?: number;
    referenceOverflowThreshold?: number;
    scrollRef?: React.RefObject<HTMLElement | null>;
}
interface ScrollHost {
    topBorder(element: HTMLElement): number;
    rowTop(element: HTMLElement): number;
    height(element: HTMLElement): number;
    visibleHeight(element: HTMLElement): number;
    contentHeight(element: HTMLElement): number;
    apply(element: HTMLElement, maxHeight: number, scrollTop: number): void;
    flush(callback: () => void): void;
}
export declare const alignItem: (props: InnerProps, host: ScrollHost) => Middleware;
export {};
//# sourceMappingURL=align.d.ts.map