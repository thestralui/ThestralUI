import type { GetProps, GetRef } from '@thestralui/web';
export declare const ScrollView: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("./WebScrollView.js").ScrollViewRef, Omit<import("@thestralui/web").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/web").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/web").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/web").RNViewProps | keyof import("@thestralui/web").StackNonStyleProps> & {
    pointerEvents?: import("@thestralui/web").ViewProps['pointerEvents'];
    style?: import("@thestralui/web").StackNonStyleProps['style'];
    contentContainerStyle?: import("@thestralui/web").StylePiece | import("@thestralui/web").StackNonStyleProps['style'];
    refreshControl?: React.ReactElement<{
        style?: import("@thestralui/web").StackNonStyleProps['style'];
    }>;
    keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
    onScroll?: import("./WebScrollView.js").WebScrollEventHandler;
    onScrollToTop?: import("./WebScrollView.js").WebScrollEventHandler;
    onScrollBeginDrag?: import("./WebScrollView.js").WebScrollEventHandler;
    onScrollEndDrag?: import("./WebScrollView.js").WebScrollEventHandler;
    onMomentumScrollBegin?: import("./WebScrollView.js").WebScrollEventHandler;
    onMomentumScrollEnd?: import("./WebScrollView.js").WebScrollEventHandler;
} & import("react").RefAttributes<import("./WebScrollView.js").ScrollViewRef>, import("@thestralui/web").StackStyleBase, {}, {
    acceptsClassName: true;
    neverFlatten: true;
}>;
export type ScrollView = GetRef<typeof ScrollView>;
export type ScrollViewProps = GetProps<typeof ScrollView>;
//# sourceMappingURL=ScrollView.d.ts.map