import * as React from 'react';
type ScrollNode = React.ComponentRef<'div'>;
declare function normalizeScrollEvent(e: React.UIEvent<ScrollNode>): {
    nativeEvent: {
        contentOffset: {
            x: number;
            y: number;
        };
        contentSize: {
            width: number;
            height: number;
        };
        layoutMeasurement: {
            width: number;
            height: number;
        };
    };
    timeStamp: number;
    persist(): void;
};
declare function compatScrollEvent(e: React.UIEvent<ScrollNode>): {
    nativeEvent: {
        contentOffset: {
            readonly x: number;
            readonly y: number;
        };
        contentSize: {
            readonly height: number;
            readonly width: number;
        };
        layoutMeasurement: {
            readonly height: number;
            readonly width: number;
        };
    };
    timeStamp: number;
};
export declare function useScrollHost(forwardedRef: React.ForwardedRef<any>, horizontal: boolean | undefined, scrollEventThrottle: number, emitScroll: ((event: ReturnType<typeof normalizeScrollEvent> | ReturnType<typeof compatScrollEvent>) => void) | undefined, compat?: boolean): {
    scrollNodeRef: React.RefObject<any>;
    innerViewRef: React.RefObject<any>;
    setScrollNodeRef: (node: any) => void;
    handleScroll: (e: React.UIEvent<ScrollNode>) => void;
};
export declare function observeScrollPages(node: HTMLElement, content: HTMLElement, trackFocus: boolean, horizontal: boolean | undefined, pagingEnabled: boolean | undefined, setPageCount: (pages: number) => void): (() => void) | undefined;
export {};
//# sourceMappingURL=scrollHost.d.ts.map