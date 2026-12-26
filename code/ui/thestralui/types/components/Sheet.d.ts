import { type Combined } from '@thestralui/core';
import { Sheet as SheetBehavior, SheetSectionRail, type SheetProps } from '@thestralui/sheet';
export declare const SheetHandle: import("@thestralui/core").RefComponent<import("@thestralui/core").ThestralUIElement, import("@thestralui/core").GetFinalProps<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("@thestralui/sheet").SheetScopes;
}, import("@thestralui/core").StackStyleBase, {
    open?: boolean | undefined;
}>>;
export declare const SheetOverlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("@thestralui/sheet").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SheetContainer: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<{
    adjustPaddingForOffscreenContent?: boolean;
}, "scope"> & {
    scope?: import("@thestralui/sheet").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SheetBackground: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<{
    disableHideBottomOverflow?: boolean;
}, "scope"> & {
    scope?: import("@thestralui/sheet").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SheetScrollView: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/scroll-view").ScrollViewRef, Omit<Omit<import("@thestralui/core").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/core").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/core").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/core").RNViewProps | keyof import("@thestralui/core").StackNonStyleProps> & {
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
} & import("react").RefAttributes<import("@thestralui/scroll-view").ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
    scope?: import("@thestralui/sheet").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, {
    acceptsClassName: true;
    neverFlatten: true;
} & import("@thestralui/core").StaticConfigPublic>;
declare const sheetParts: {
    Container: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<{
        adjustPaddingForOffscreenContent?: boolean;
    }, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Background: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<{
        disableHideBottomOverflow?: boolean;
    }, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Handle: import("@thestralui/core").RefComponent<import("@thestralui/core").ThestralUIElement, import("@thestralui/core").GetFinalProps<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, {
        open?: boolean | undefined;
    }>>;
    ScrollView: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/scroll-view").ScrollViewRef, Omit<Omit<import("@thestralui/core").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/core").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/core").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/core").RNViewProps | keyof import("@thestralui/core").StackNonStyleProps> & {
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
    } & import("react").RefAttributes<import("@thestralui/scroll-view").ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, {
        acceptsClassName: true;
        neverFlatten: true;
    } & import("@thestralui/core").StaticConfigPublic>;
    SectionRail: typeof SheetSectionRail;
};
export declare const SheetRoot: import("@thestralui/core").RefComponent<import("@thestralui/react-native-types").ViewInstance, SheetProps>;
export declare const SheetControlled: Combined<import("@thestralui/core").RefComponent<import("@thestralui/react-native-types").ViewInstance, Omit<SheetProps, "onOpenChange" | "open">>, {
    Container: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<{
        adjustPaddingForOffscreenContent?: boolean;
    }, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Background: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<{
        disableHideBottomOverflow?: boolean;
    }, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Handle: import("@thestralui/core").RefComponent<import("@thestralui/core").ThestralUIElement, import("@thestralui/core").GetFinalProps<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, {
        open?: boolean | undefined;
    }>>;
    ScrollView: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/scroll-view").ScrollViewRef, Omit<Omit<import("@thestralui/core").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/core").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/core").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/core").RNViewProps | keyof import("@thestralui/core").StackNonStyleProps> & {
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
    } & import("react").RefAttributes<import("@thestralui/scroll-view").ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/sheet").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, {
        acceptsClassName: true;
        neverFlatten: true;
    } & import("@thestralui/core").StaticConfigPublic>;
    SectionRail: typeof SheetSectionRail;
}>;
export declare const Sheet: Combined<typeof SheetRoot, typeof sheetParts & {
    Root: typeof SheetRoot;
    Controlled: typeof SheetControlled;
    useAnimatedPosition: typeof SheetBehavior.useAnimatedPosition;
}>;
export {};
//# sourceMappingURL=Sheet.d.ts.map