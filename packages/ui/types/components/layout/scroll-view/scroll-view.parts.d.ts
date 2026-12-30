import type { GetProps } from '../../../styling/types/types.js';
import type { GetRef } from '../../../styling/types/GetRef.js';
export declare const ScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("./web-scroll-view.js").ScrollViewRef, Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
    pointerEvents?: import("../../../styling/View.js").ViewProps['pointerEvents'];
    style?: import("../../../styling/types/types.js").StackNonStyleProps['style'];
    contentContainerStyle?: import("../../../styling/types/types.js").StylePiece | import("../../../styling/types/types.js").StackNonStyleProps['style'];
    refreshControl?: React.ReactElement<{
        style?: import("../../../styling/types/types.js").StackNonStyleProps['style'];
    }>;
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
    onScroll?: import("./web-scroll-view.js").WebScrollEventHandler;
    onScrollToTop?: import("./web-scroll-view.js").WebScrollEventHandler;
    onScrollBeginDrag?: import("./web-scroll-view.js").WebScrollEventHandler;
    onScrollEndDrag?: import("./web-scroll-view.js").WebScrollEventHandler;
    onMomentumScrollBegin?: import("./web-scroll-view.js").WebScrollEventHandler;
    onMomentumScrollEnd?: import("./web-scroll-view.js").WebScrollEventHandler;
} & import("react").RefAttributes<import("./web-scroll-view.js").ScrollViewRef>, import("../../../styling/types/types.js").StackStyleBase, {}, {
    acceptsClassName: true;
    neverFlatten: true;
}>;
export type ScrollView = GetRef<typeof ScrollView>;
export type ScrollViewProps = GetProps<typeof ScrollView>;
//# sourceMappingURL=scroll-view.parts.d.ts.map