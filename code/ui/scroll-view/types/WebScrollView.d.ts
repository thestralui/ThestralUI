import { type ViewProps, type RNViewProps, type StackNonStyleProps, type StylePiece } from '@thestralui/web';
import type { ScrollViewProps as NativeScrollViewProps } from '@thestralui/react-native-types';
import * as React from 'react';
export interface ScrollViewMethods {
    getScrollResponder: () => any;
    getScrollableNode: () => React.ComponentRef<'span'>;
    getInnerViewNode: () => React.ComponentRef<'span'>;
    getInnerViewRef: () => React.ComponentRef<'span'>;
    getNativeScrollRef: () => React.ComponentRef<'span'>;
    scrollTo: (options?: {
        x?: number;
        y?: number;
        animated?: boolean;
    }) => void;
    scrollToEnd: (options?: {
        animated?: boolean;
    }) => void;
    flashScrollIndicators: () => void;
}
export type ScrollViewRef = React.ComponentRef<'span'> & ScrollViewMethods;
export type WebScrollEvent = {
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
    /** Present on dispatched events. Older caller-created snapshots can omit it. */
    persist?(): void;
};
export type WebScrollEventHandler = {
    onScroll(event: WebScrollEvent): void;
}['onScroll'];
export type WebScrollViewProps = Omit<StackNonStyleProps, 'onScroll' | 'style'> & RNViewProps & Omit<NativeScrollViewProps, keyof StackNonStyleProps | 'pointerEvents' | keyof RNViewProps | 'style' | 'contentContainerStyle' | 'refreshControl' | 'keyboardShouldPersistTaps' | 'onScroll' | 'onScrollToTop' | 'onScrollBeginDrag' | 'onScrollEndDrag' | 'onMomentumScrollBegin' | 'onMomentumScrollEnd'> & {
    pointerEvents?: ViewProps['pointerEvents'];
    style?: StackNonStyleProps['style'];
    contentContainerStyle?: StylePiece | StackNonStyleProps['style'];
    refreshControl?: React.ReactElement<{
        style?: StackNonStyleProps['style'];
    }>;
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
    onScroll?: WebScrollEventHandler;
    onScrollToTop?: WebScrollEventHandler;
    onScrollBeginDrag?: WebScrollEventHandler;
    onScrollEndDrag?: WebScrollEventHandler;
    onMomentumScrollBegin?: WebScrollEventHandler;
    onMomentumScrollEnd?: WebScrollEventHandler;
};
export declare const WebScrollView: React.ForwardRefExoticComponent<Omit<StackNonStyleProps, "onScroll" | "style"> & RNViewProps & Omit<NativeScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof RNViewProps | keyof StackNonStyleProps> & {
    pointerEvents?: ViewProps['pointerEvents'];
    style?: StackNonStyleProps['style'];
    contentContainerStyle?: StylePiece | StackNonStyleProps['style'];
    refreshControl?: React.ReactElement<{
        style?: StackNonStyleProps['style'];
    }>;
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
    onScroll?: WebScrollEventHandler;
    onScrollToTop?: WebScrollEventHandler;
    onScrollBeginDrag?: WebScrollEventHandler;
    onScrollEndDrag?: WebScrollEventHandler;
    onMomentumScrollBegin?: WebScrollEventHandler;
    onMomentumScrollEnd?: WebScrollEventHandler;
} & React.RefAttributes<ScrollViewRef>>;
//# sourceMappingURL=WebScrollView.d.ts.map