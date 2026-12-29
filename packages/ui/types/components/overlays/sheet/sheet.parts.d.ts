import { type ViewProps } from '../../../styling/types/native-view.js';
import { type ThestralUIElement } from '../../../styling/types/types.js';
import type { FunctionComponent, Ref } from 'react';
import type { ViewInstance as RNView } from '../../../styling/types/native/index.js';
import { useAnimatedPosition } from './sheet-context.js';
import { SheetScrollView } from './sheet-scroll-view.js';
import type { SheetProps } from './sheet.types.js';
export type * from './sheet.types.js';
export declare const SheetHandle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SheetOverlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
type ExtraContainerProps = {
    /**
     * Adds padding accounting for the currently offscreen content, so if you put a flex element inside
     * the sheet, it will always flex to the height of the visible amount of the sheet. If this is not
     * turned on, the inner content is always set to the max height of the sheet.
     */
    adjustPaddingForOffscreenContent?: boolean;
};
export declare const SheetContainer: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<ExtraContainerProps, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
type ExtraBackgroundProps = {
    /**
     * Disables the default background extension below the sheet. Leave this off
     * when a spring can overshoot on open so page content never shows through.
     */
    disableHideBottomOverflow?: boolean;
};
export declare const SheetBackground: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<ExtraBackgroundProps, "scope"> & {
    scope?: import("./sheet.types.js").SheetScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SheetRoot: import("../../../runtime/refs/index.js").RefComponent<RNView, SheetProps>;
export declare const Sheet: import("../../../styling/withStaticProperties.js").Combined<import("../../../runtime/refs/index.js").RefComponent<RNView, SheetProps>, {
    Root: import("../../../runtime/refs/index.js").RefComponent<RNView, SheetProps>;
    Controlled: FunctionComponent<Omit<SheetProps, 'open' | 'onOpenChange'> & {
        ref?: Ref<RNView>;
    }> & {
        Container: typeof SheetContainer;
        Background: typeof SheetBackground;
        Overlay: typeof SheetOverlay;
        Handle: typeof SheetHandle;
        ScrollView: typeof SheetScrollView;
    };
    useAnimatedPosition: typeof useAnimatedPosition;
    Container: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<ExtraContainerProps, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Background: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<ExtraBackgroundProps, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Overlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Handle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./sheet.types.js").SheetScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../layout/scroll-view/index.js").ScrollViewRef, Omit<Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
        pointerEvents?: ViewProps['pointerEvents'];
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
    }>;
}>;
export declare const SheetControlled: FunctionComponent<Omit<SheetProps, "onOpenChange" | "open"> & {
    ref?: Ref<RNView>;
}> & {
    Container: typeof SheetContainer;
    Background: typeof SheetBackground;
    Overlay: typeof SheetOverlay;
    Handle: typeof SheetHandle;
    ScrollView: typeof SheetScrollView;
};
//# sourceMappingURL=sheet.parts.d.ts.map