import type { ScrollViewRef } from '../../layout/scroll-view/index.js';
import React from 'react';
export declare const SheetScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ScrollViewRef, Omit<Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
    pointerEvents?: import("../../../styling/View.js").ViewProps['pointerEvents'];
    style?: import("../../../styling/types/types.js").StackNonStyleProps['style'];
    contentContainerStyle?: import("../../../styling/types/types.js").StylePiece | import("../../../styling/types/types.js").StackNonStyleProps['style'];
    refreshControl?: React.ReactElement<{
        style?: import("../../../styling/types/types.js").StackNonStyleProps['style'];
    }>;
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
    onScroll?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
    onScrollToTop?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
    onScrollBeginDrag?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
    onScrollEndDrag?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
    onMomentumScrollBegin?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
    onMomentumScrollEnd?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
} & React.RefAttributes<ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, {
    acceptsClassName: true;
    neverFlatten: true;
}>;
//# sourceMappingURL=sheet-scroll-view.d.ts.map