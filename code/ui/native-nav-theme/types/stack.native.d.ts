import type { NavigationBarProps, NavigationSearchFieldProps, NavigationToolbarProps } from './stackTypes.js';
export { NavigationHeaderCircle } from './NavigationHeaderCircle.js';
export { NavigationStack, type NavigationStackProps } from './NavigationStack.js';
export { NavigationStackProvider, type NavigationStackHosts } from './stackHosts.js';
export type * from './stackTypes.js';
export declare const usesSystemNavigationBar: boolean;
export declare const useNavigationScrollToTop: (scrollRef: import("react").RefObject<{
    scrollTo(options: {
        y: number;
        animated: boolean;
    }): void;
} | null>, headerHeight?: number, onScrollOffset?: (y: number) => void) => {
    scrollViewProps: {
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
export declare function NavigationBar(props: NavigationBarProps): import("react").JSX.Element;
export declare function NavigationToolbar(props: NavigationToolbarProps): import("react").JSX.Element | null;
export declare function NavigationSearchField(props: NavigationSearchFieldProps): import("react").JSX.Element;
export { SectionScrollView, CollapsingMediaScrollView, type CollapsingMediaScrollViewProps, MediaMosaic, DisclosureRows, type SectionScrollViewProps, } from './SectionScrollView.js';
//# sourceMappingURL=stack.native.d.ts.map