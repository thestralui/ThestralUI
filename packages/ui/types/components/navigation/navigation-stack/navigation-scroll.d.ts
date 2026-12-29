import { type RefObject } from 'react';
import { type ScrollGroups } from './navigation-scroll-groups.js';
import type { ScrollViewProps } from '../../../styling/ports/native-host.js';
/** Combine physical overlay clearance with the insets already applied by the caller and UIKit. */
export declare function scrollViewportForOverlay({ contentInset, scrollIndicatorInsets, automaticallyAdjustsScrollIndicatorInsets, }: ScrollViewProps, overlay: number, automaticBottom?: number, keyboard?: number): {
    markerStyle: {
        flex: number;
        marginBottom: number;
    } | {
        marginBottom?: undefined;
        flex: number;
    };
    scrollProps?: undefined;
} | {
    markerStyle: {
        flex: number;
        marginBottom: number;
    } | {
        marginBottom?: undefined;
        flex: number;
    };
    scrollProps: {
        contentInset: {
            left?: number | undefined;
            right?: number | undefined;
            top?: number | undefined;
            bottom: number;
        };
        scrollIndicatorInsets: {
            left?: number | undefined;
            right?: number | undefined;
            top?: number | undefined;
            bottom: number;
        };
    };
};
type ScrollTarget = {
    scrollTo(options: {
        y: number;
        animated: boolean;
    }): void;
    readonly scrollTop?: number;
    getBoundingClientRect?: () => {
        top: number;
        height: number;
    };
};
type ScrollEvent = {
    nativeEvent: {
        contentOffset: {
            x: number;
            y: number;
        };
    };
};
export declare function createNavigationScrollHook(useSystemHeader: boolean): (scrollRef: RefObject<ScrollTarget | null>, headerHeight?: number, onScrollOffset?: (y: number) => void, alignGroups?: 'animated' | 'immediate' | 'rows') => {
    scrollGroups: ScrollGroups | null;
    cancelDrag: () => void;
    hasActiveDrag: () => boolean;
    alignAfterInsetChange: (direction: boolean | 'expand') => void;
    scrollViewProps: {
        snapToOffsets?: number[] | undefined;
        snapToStart?: boolean | undefined;
        snapToEnd?: boolean | undefined;
        onTouchStartCapture?: (() => void) | undefined;
        onMomentumScrollEnd?: (({ nativeEvent: { contentOffset } }: ScrollEvent, y?: number) => void) | undefined;
        contentInsetAdjustmentBehavior: 'automatic';
        scrollToOverflowEnabled: boolean;
        onScrollBeginDrag(event: ScrollEvent): void;
        onScroll(event: ScrollEvent): void;
    };
    scrollToTop(animated?: boolean): void;
};
export {};
//# sourceMappingURL=navigation-scroll.d.ts.map