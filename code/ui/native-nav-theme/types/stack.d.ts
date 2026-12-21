export { WebNavigationBar as NavigationBar, WebNavigationToolbar as NavigationToolbar, } from './WebNavigationBar.js';
export { WebSearchField as NavigationSearchField } from './WebSearchField.js';
export { NavigationHeaderCircle } from './NavigationHeaderCircle.js';
export { NavigationStack, type NavigationStackProps } from './NavigationStack.js';
export { NavigationStackProvider, type NavigationStackHosts } from './stackHosts.js';
export type * from './stackTypes.js';
export { NavigationScrollGroup, NavigationScrollGroups } from './navigationScrollGroups.js';
export declare const usesSystemNavigationBar = false;
export declare const useNavigationScrollToTop: (scrollRef: import("react").RefObject<{
    scrollTo(options: {
        y: number;
        animated: boolean;
    }): void;
    readonly scrollTop?: number;
    getBoundingClientRect?: () => {
        top: number;
        height: number;
    };
} | null>, headerHeight?: number, onScrollOffset?: (y: number) => void, alignGroups?: 'animated' | 'immediate' | 'rows') => {
    scrollGroups: import("./navigationScrollGroups.js").ScrollGroups | null;
    cancelDrag: () => void;
    hasActiveDrag: () => boolean;
    alignAfterInsetChange: (direction: boolean | 'expand') => void;
    scrollViewProps: {
        snapToOffsets?: number[] | undefined;
        snapToStart?: boolean | undefined;
        snapToEnd?: boolean | undefined;
        onTouchStartCapture?: (() => void) | undefined;
        onMomentumScrollEnd?: (({ nativeEvent: { contentOffset } }: {
            nativeEvent: {
                contentOffset: {
                    x: number;
                    y: number;
                };
            };
        }, y?: number) => void) | undefined;
        contentInsetAdjustmentBehavior: 'automatic';
        scrollToOverflowEnabled: boolean;
        onScrollBeginDrag(event: {
            nativeEvent: {
                contentOffset: {
                    x: number;
                    y: number;
                };
            };
        }): void;
        onScroll(event: {
            nativeEvent: {
                contentOffset: {
                    x: number;
                    y: number;
                };
            };
        }): void;
    };
    scrollToTop(animated?: boolean): void;
};
export { SectionScrollView, CollapsingMediaScrollView, type CollapsingMediaScrollViewProps, MediaMosaic, DisclosureRows, type SectionScrollViewProps, } from './SectionScrollView.js';
//# sourceMappingURL=stack.d.ts.map