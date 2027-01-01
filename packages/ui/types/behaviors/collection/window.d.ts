import type { ActiveItem } from './active-item.js';
type Layout = {
    nativeEvent: {
        layout: {
            width: number;
            height: number;
        };
    };
};
type Scroll = {
    nativeEvent: {
        contentOffset: {
            y: number;
        };
    };
};
type Scroller = {
    scrollTo(options: {
        y: number;
        animated: boolean;
    }): void;
};
/** Mount a viewport of overscan on either side and retain the focus owner.
 * Render each gap before its row and the tail after the last row. */
export declare function useListWindow(items: readonly ActiveItem[], active: number, estimate?: number, maxHeight?: number): {
    rows: {
        index: number;
        gap: number;
        onLayout({ nativeEvent: { layout } }: Layout): void;
    }[];
    tail: number;
    lastVisible: number;
    scrollProps: {
        ref: (node: Scroller | null) => void;
        maxHeight: number;
        scrollEventThrottle: number;
        keyboardShouldPersistTaps: 'handled';
        onLayout({ nativeEvent: { layout: { width, height }, }, }: Layout): void;
        onScroll({ nativeEvent: { contentOffset: { y }, }, }: Scroll): void;
    };
};
export {};
//# sourceMappingURL=window.d.ts.map