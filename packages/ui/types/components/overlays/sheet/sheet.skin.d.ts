import { type Combined } from '../../../styling/withStaticProperties.js';
import { Sheet as SheetBehavior, SheetSectionRail, type SheetProps } from './index.js';
export declare const SheetHandle: import("../../../runtime/refs/index.js").RefComponent<import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").GetFinalProps<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, {
    open?: boolean | undefined;
}>>;
export declare const SheetOverlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SheetContainer: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<{
    adjustPaddingForOffscreenContent?: boolean;
}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SheetBackground: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<{
    disableHideBottomOverflow?: boolean;
}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SheetScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../layout/scroll-view/index.js").ScrollViewRef, Omit<Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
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
} & import("react").RefAttributes<import("../../layout/scroll-view/index.js").ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, {
    acceptsClassName: true;
    neverFlatten: true;
} & import("../../../styling/types/types.js").StaticConfigPublic>;
declare const sheetParts: {
    Container: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<{
        adjustPaddingForOffscreenContent?: boolean;
    }, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Background: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<{
        disableHideBottomOverflow?: boolean;
    }, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Overlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Handle: import("../../../runtime/refs/index.js").RefComponent<import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").GetFinalProps<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        open?: boolean | undefined;
    }>>;
    ScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../layout/scroll-view/index.js").ScrollViewRef, Omit<Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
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
    } & import("react").RefAttributes<import("../../layout/scroll-view/index.js").ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, {
        acceptsClassName: true;
        neverFlatten: true;
    } & import("../../../styling/types/types.js").StaticConfigPublic>;
    SectionRail: typeof SheetSectionRail;
};
export declare const SheetRoot: import("../../../runtime/refs/index.js").RefComponent<import("../../../styling/types/native/index.js").ViewInstance, SheetProps>;
export declare const SheetControlled: Combined<import("../../../runtime/refs/index.js").RefComponent<import("../../../styling/types/native/index.js").ViewInstance, Omit<SheetProps, "onOpenChange" | "open">>, {
    Container: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<{
        adjustPaddingForOffscreenContent?: boolean;
    }, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Background: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<{
        disableHideBottomOverflow?: boolean;
    }, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Overlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Handle: import("../../../runtime/refs/index.js").RefComponent<import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").GetFinalProps<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        open?: boolean | undefined;
    }>>;
    ScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../layout/scroll-view/index.js").ScrollViewRef, Omit<Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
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
    } & import("react").RefAttributes<import("../../layout/scroll-view/index.js").ScrollViewRef>, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, {
        acceptsClassName: true;
        neverFlatten: true;
    } & import("../../../styling/types/types.js").StaticConfigPublic>;
    SectionRail: typeof SheetSectionRail;
}>;
export declare const Sheet: Combined<typeof SheetRoot, typeof sheetParts & {
    Root: typeof SheetRoot;
    Controlled: typeof SheetControlled;
    useAnimatedPosition: typeof SheetBehavior.useAnimatedPosition;
}>;
export {};
//# sourceMappingURL=sheet.skin.d.ts.map