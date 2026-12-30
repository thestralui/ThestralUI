export { WebNavigationBar as NavigationBar, WebNavigationToolbar as NavigationToolbar, } from './web-navigation-bar.js';
export { WebSearchField as NavigationSearchField } from '../navigation-search-field/web-search-field.js';
export { NavigationHeaderCircle } from './navigation-header-circle.js';
export { NavigationStack, type NavigationStackProps, } from '../navigation-stack/navigation-stack.parts.js';
export { NavigationStackProvider, type NavigationStackHosts, } from '../navigation-stack/stack-hosts.js';
export type * from '../navigation-stack/stack-types.js';
export { NavigationScrollGroup, NavigationScrollGroups, } from '../navigation-stack/navigation-scroll-groups.js';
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
    scrollGroups: import("../navigation-stack/navigation-scroll-groups.js").ScrollGroups | null;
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
export { SectionScrollView, CollapsingMediaScrollView, type CollapsingMediaScrollViewProps, MediaMosaic, DisclosureRows, type SectionScrollViewProps, } from '../../layout/section-scroll-view/section-scroll-view.parts.js';
//# sourceMappingURL=stack.d.ts.map