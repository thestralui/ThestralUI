import type { GetProps } from '@thestralui/core';
import * as React from 'react';
import { SelectContent } from './SelectContent.js';
import type { SelectProps, SelectScopedProps, SelectValueForMode } from './types.js';
export type SelectValue<Value extends string = string, Multiple extends boolean | undefined = false> = SelectValueForMode<Value, Multiple>;
export declare const SelectValueFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").RNThestralUITextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectValueExtraProps = SelectScopedProps<{
    placeholder?: React.ReactNode;
    separator?: string;
}>;
export type SelectValueProps = GetProps<typeof SelectValueFrame> & SelectValueExtraProps;
export declare const SelectValue: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
    placeholder?: React.ReactNode;
    separator?: string;
} & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{}, "placeholder" | "scope" | "separator">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectIcon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectItemIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectItemIndicatorProps = SelectScopedProps<GetProps<typeof SelectItemIndicatorFrame>>;
export declare const SelectItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: string;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectIndicatorProps = GetProps<typeof SelectIndicatorFrame>;
export declare const SelectIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectGroupFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectGroup: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectLabelFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").RNThestralUITextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectLabelProps = SelectScopedProps<GetProps<typeof SelectLabelFrame>>;
export declare const SelectLabel: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectSeparator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare function SelectRoot<Value extends string = string, Multiple extends boolean | undefined = false>(props: SelectScopedProps<SelectProps<Value, Multiple>>): React.JSX.Element;
export declare const Select: import("@thestralui/helpers").Combined<typeof SelectRoot, {
    Root: typeof SelectRoot;
    Adapt: import("@thestralui/helpers").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
    Content: typeof SelectContent;
    Group: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Icon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    Item: React.FC<Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("./SelectItem.js").SelectItemExtraProps> & import("./SelectItem.js").SelectItemExtraProps & {
        scope?: import("./types.js").SelectScopes;
    }, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, "scope" | keyof import("./SelectItem.js").SelectItemExtraProps>> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "accessibilityActions" | "accessibilityElementsHidden" | "accessibilityHint" | "accessibilityIgnoresInvertColors" | "accessibilityLabel" | "accessibilityLabelledBy" | "accessibilityLanguage" | "accessibilityLargeContentTitle" | "accessibilityLiveRegion" | "accessibilityRespondsToUserInteraction" | "accessibilityRole" | "accessibilityShowsLargeContentViewer" | "accessibilityState" | "accessibilityValue" | "accessibilityViewIsModal" | "accessible" | "animatedBy" | "aria-busy" | "aria-checked" | "aria-disabled" | "aria-expanded" | "aria-hidden" | "aria-label" | "aria-labelledby" | "aria-live" | "aria-modal" | "aria-selected" | "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "aria-valuetext" | "asChild" | "children" | "className" | "collapsable" | "collapsableChildren" | "container" | "dangerouslySetInnerHTML" | "debug" | "delayLongPress" | "delayPressIn" | "delayPressOut" | "disableClassName" | "disableNativeStyle" | "disableOptimization" | "download" | "experimental_accessibilityOrder" | "forceStyle" | "group" | "hasTVPreferredFocus" | "hitSlop" | "htmlFor" | "id" | "importantForAccessibility" | "name" | "nativeBackgroundAndroid" | "nativeForegroundAndroid" | "nativeID" | "needsOffscreenAlphaCompositing" | "nextFocusDown" | "nextFocusForward" | "nextFocusLeft" | "nextFocusRight" | "nextFocusUp" | "onAccessibilityAction" | "onAccessibilityEscape" | "onAccessibilityTap" | "onBeforeInput" | "onBlur" | "onBlurCapture" | "onChange" | "onClick" | "onClickCapture" | "onContextMenu" | "onCopy" | "onCut" | "onDoubleClick" | "onDrag" | "onDragEnd" | "onDragEnter" | "onDragLeave" | "onDragOver" | "onDragStart" | "onDrop" | "onFocus" | "onFocusCapture" | "onGotPointerCapture" | "onGotPointerCaptureCapture" | "onHoverIn" | "onHoverOut" | "onInput" | "onKeyDown" | "onKeyDownCapture" | "onKeyUp" | "onKeyUpCapture" | "onLayout" | "onLongPress" | "onLostPointerCapture" | "onLostPointerCaptureCapture" | "onMagicTap" | "onMouseDown" | "onMouseEnter" | "onMouseLeave" | "onMouseMove" | "onMouseOut" | "onMouseOver" | "onMouseUp" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onPaste" | "onPointerCancel" | "onPointerCancelCapture" | "onPointerDown" | "onPointerDownCapture" | "onPointerEnter" | "onPointerEnterCapture" | "onPointerLeave" | "onPointerLeaveCapture" | "onPointerMove" | "onPointerMoveCapture" | "onPointerOut" | "onPointerOutCapture" | "onPointerOver" | "onPointerOverCapture" | "onPointerUp" | "onPointerUpCapture" | "onPress" | "onPressIn" | "onPressOut" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScroll" | "onScrollShouldSetResponder" | "onScrollShouldSetResponderCapture" | "onSelectionChangeShouldSetResponder" | "onSelectionChangeShouldSetResponderCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "onTouchCancel" | "onTouchCancelCapture" | "onTouchEnd" | "onTouchEndCapture" | "onTouchMove" | "onTouchMoveCapture" | "onTouchStart" | "onTouchStartCapture" | "onWheel" | "pressRetentionOffset" | "rel" | "removeClippedSubviews" | "render" | "renderToHardwareTextureAndroid" | "role" | "scope" | "screenReaderFocusable" | "shouldRasterizeIOS" | "style" | "tabIndex" | "target" | "testID" | "theme" | "themeShallow" | "untilMeasured" | keyof import("./SelectItem.js").SelectItemExtraProps> & {
        ref?: React.Ref<import("@thestralui/core").ThestralUIElement> | undefined;
    }>;
    ItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ItemText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Label: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollDownButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollUpButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Separator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    Trigger: React.FC<Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, "scope">> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
        ref?: React.Ref<import("@thestralui/core").ThestralUIElement> | undefined;
    }>;
    Value: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "placeholder" | "scope" | "separator">, import("@thestralui/core").StaticConfigPublic>;
    Viewport: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableScroll" | "scope" | "size"> & {
        size?: string | boolean;
        disableScroll?: boolean;
    } & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableScroll" | "scope" | "size">, import("@thestralui/core").StaticConfigPublic>;
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    FocusScope: (props: import("@thestralui/focus-scope/types/types").ScopedProps<import("@thestralui/focus-scope").FocusScopeControllerProps>) => React.JSX.Element;
}>;
//# sourceMappingURL=Select.d.ts.map