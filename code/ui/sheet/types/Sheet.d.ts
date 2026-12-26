import { type ThestralUIElement, type ViewProps } from '@thestralui/core';
import type { FunctionComponent, Ref } from 'react';
import type { ViewInstance as RNView } from '@thestralui/react-native-types';
import { useAnimatedPosition } from './SheetContext.js';
import { SheetScrollView } from './SheetScrollView.js';
import type { SheetProps } from './types.js';
export type * from './types.js';
export declare const SheetHandle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./types.js").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SheetOverlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
    scope?: import("./types.js").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "scope">, import("@thestralui/core").StaticConfigPublic>;
type ExtraContainerProps = {
    /**
     * Adds padding accounting for the currently offscreen content, so if you put a flex element inside
     * the sheet, it will always flex to the height of the visible amount of the sheet. If this is not
     * turned on, the inner content is always set to the max height of the sheet.
     */
    adjustPaddingForOffscreenContent?: boolean;
};
export declare const SheetContainer: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<ExtraContainerProps, "scope"> & {
    scope?: import("./types.js").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("@thestralui/core").StaticConfigPublic>;
type ExtraBackgroundProps = {
    /**
     * Disables the default background extension below the sheet. Leave this off
     * when a spring can overshoot on open so page content never shows through.
     */
    disableHideBottomOverflow?: boolean;
};
export declare const SheetBackground: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<ExtraBackgroundProps, "scope"> & {
    scope?: import("./types.js").SheetScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SheetRoot: import("@thestralui/core").RefComponent<RNView, SheetProps>;
export declare const Sheet: import("@thestralui/core").Combined<import("@thestralui/core").RefComponent<RNView, SheetProps>, {
    Root: import("@thestralui/core").RefComponent<RNView, SheetProps>;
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
    Container: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "adjustPaddingForOffscreenContent" | "scope"> & Omit<ExtraContainerProps, "scope"> & {
        scope?: import("./types.js").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "adjustPaddingForOffscreenContent" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Background: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableHideBottomOverflow" | "scope"> & Omit<ExtraBackgroundProps, "scope"> & {
        scope?: import("./types.js").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableHideBottomOverflow" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./types.js").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Handle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & Omit<{}, "scope"> & {
        scope?: import("./types.js").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollView: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/scroll-view").ScrollViewRef, Omit<Omit<import("@thestralui/core").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/core").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/core").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/core").RNViewProps | keyof import("@thestralui/core").StackNonStyleProps> & {
        pointerEvents?: import("@thestralui/web").ViewProps['pointerEvents'];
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
        scope?: import("./types.js").SheetScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, {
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
//# sourceMappingURL=Sheet.d.ts.map