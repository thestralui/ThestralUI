import type { ScrollViewRef } from '@thestralui/scroll-view';
import React from 'react';
export declare const SheetScrollView: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ScrollViewRef, Omit<Omit<import("@thestralui/core").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/core").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/core").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/core").RNViewProps | keyof import("@thestralui/core").StackNonStyleProps> & {
    pointerEvents?: import("@thestralui/core").ViewProps['pointerEvents'];
    style?: import("@thestralui/core").StackNonStyleProps['style'];
    contentContainerStyle?: import("@thestralui/core").StylePiece | import("@thestralui/core").StackNonStyleProps['style'];
    refreshControl?: React.ReactElement<{
        style?: import("@thestralui/core").StackNonStyleProps['style'];
    }>;
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
    onScroll?: import("@thestralui/scroll-view").WebScrollEventHandler;
    onScrollToTop?: import("@thestralui/scroll-view").WebScrollEventHandler;
    onScrollBeginDrag?: import("@thestralui/scroll-view").WebScrollEventHandler;
    onScrollEndDrag?: import("@thestralui/scroll-view").WebScrollEventHandler;
    onMomentumScrollBegin?: import("@thestralui/scroll-view").WebScrollEventHandler;
    onMomentumScrollEnd?: import("@thestralui/scroll-view").WebScrollEventHandler;
} & React.RefAttributes<ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./types.js").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, {
    acceptsClassName: true;
    neverFlatten: true;
}>;
//# sourceMappingURL=SheetScrollView.d.ts.map