import type { GlassButtonProps, GlassProps } from './types.js';
import type { MapProps } from './systemServiceTypes.js';
import type { ContextMenuProps, EditMenuProps } from './interactionTypes.js';
import type { PageIndicatorProps } from './pageIndicatorModel.js';
export { GlassBackdrop } from './sameStyleBackdrop.native.js';
export { useActionPresentation } from './presentationContext.js';
export type { PresentationActions } from './presentationTypes.js';
export { ActionPresentationProvider } from './sameStylePresentations.native.js';
export { Glass } from './sameStyleGlass.native.js';
export declare function ContextMenu(props: ContextMenuProps): import("react").JSX.Element;
export declare function EditMenu(props: EditMenuProps): import("react").JSX.Element;
export declare function PageIndicator(props: PageIndicatorProps): import("react").JSX.Element;
export declare const GlassButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "accessibilityActions" | "accessibilityElementsHidden" | "accessibilityHint" | "accessibilityIgnoresInvertColors" | "accessibilityLabel" | "accessibilityLabelledBy" | "accessibilityLanguage" | "accessibilityLargeContentTitle" | "accessibilityLiveRegion" | "accessibilityRespondsToUserInteraction" | "accessibilityRole" | "accessibilityShowsLargeContentViewer" | "accessibilityState" | "accessibilityValue" | "accessibilityViewIsModal" | "accessible" | "animatedBy" | "aria-busy" | "aria-checked" | "aria-disabled" | "aria-expanded" | "aria-hidden" | "aria-label" | "aria-labelledby" | "aria-live" | "aria-modal" | "aria-pressed" | "aria-selected" | "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "aria-valuetext" | "asChild" | "buttonVariant" | "className" | "collapsable" | "collapsableChildren" | "compactHeight" | "compactWidth" | "container" | "contentSizeCategory" | "dangerouslySetInnerHTML" | "debug" | "delayLongPress" | "delayPressIn" | "delayPressOut" | "disableClassName" | "disableNativeStyle" | "disableOptimization" | "disabled" | "disabledForegroundColor" | "experimental_accessibilityOrder" | "filled" | "filterChip" | "forceStyle" | "foregroundColor" | "group" | "hasTVPreferredFocus" | "highlightedTint" | "hitSlop" | "htmlFor" | "id" | "imagePlacement" | "importantForAccessibility" | "leadingSystemImage" | "matchRowHeight" | "materialAppearance" | "menu" | "menuSelection" | "menuTrigger" | "name" | "nativeBackgroundAndroid" | "nativeForegroundAndroid" | "nativeID" | "needsOffscreenAlphaCompositing" | "nextFocusDown" | "nextFocusForward" | "nextFocusLeft" | "nextFocusRight" | "nextFocusUp" | "onAccessibilityAction" | "onAccessibilityEscape" | "onAccessibilityTap" | "onBeforeInput" | "onBlur" | "onBlurCapture" | "onChange" | "onClickCapture" | "onContextMenu" | "onCopy" | "onCut" | "onDoubleClick" | "onDrag" | "onDragEnd" | "onDragEnter" | "onDragLeave" | "onDragOver" | "onDragStart" | "onDrop" | "onFocus" | "onFocusCapture" | "onGotPointerCapture" | "onGotPointerCaptureCapture" | "onHoverIn" | "onHoverOut" | "onInput" | "onKeyDown" | "onKeyDownCapture" | "onKeyUp" | "onKeyUpCapture" | "onLayout" | "onLostPointerCapture" | "onLostPointerCaptureCapture" | "onMagicTap" | "onMenuOpenChange" | "onMouseDown" | "onMouseEnter" | "onMouseLeave" | "onMouseMove" | "onMouseOut" | "onMouseOver" | "onMouseUp" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onPaste" | "onPointerCancel" | "onPointerCancelCapture" | "onPointerDown" | "onPointerDownCapture" | "onPointerEnter" | "onPointerEnterCapture" | "onPointerLeave" | "onPointerLeaveCapture" | "onPointerMove" | "onPointerMoveCapture" | "onPointerOut" | "onPointerOutCapture" | "onPointerOver" | "onPointerOverCapture" | "onPointerUp" | "onPointerUpCapture" | "onPress" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScroll" | "onScrollShouldSetResponder" | "onScrollShouldSetResponderCapture" | "onSelectionChangeShouldSetResponder" | "onSelectionChangeShouldSetResponderCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "onTouchCancel" | "onTouchCancelCapture" | "onTouchEnd" | "onTouchEndCapture" | "onTouchMove" | "onTouchMoveCapture" | "onTouchStart" | "onTouchStartCapture" | "onWheel" | "opaqueTint" | "pressRetentionOffset" | "prominent" | "ref" | "removeClippedSubviews" | "render" | "renderToHardwareTextureAndroid" | "role" | "screenReaderFocusable" | "shape" | "shouldRasterizeIOS" | "size" | "style" | "surface" | "symbolEffect" | "systemImage" | "systemImageColor" | "systemImageSize" | "tabIndex" | "target" | "testID" | "theme" | "themeShallow" | "tint" | "title" | "titleUnderline" | "typographyRole" | "untilMeasured" | keyof {
    children?: import("react").ReactNode;
    rel?: string;
    download?: boolean | string;
} | keyof import("@thestralui/core").StackStyleBase> & Omit<GlassProps, "glassStyle" | "interactive" | "onClick" | "onLongPress" | "onPress" | "onPressIn" | "onPressOut" | "size"> & {
    ref?: React.Ref<import("@thestralui/core").ThestralUIElement>;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    buttonVariant?: 'filled' | 'tinted' | 'bordered' | 'plain' | 'destructive' | 'glass';
    filterChip?: boolean;
    typographyRole?: import("@thestralui/web/typography").TypographyRole;
    title?: string;
    systemImage?: string;
    leadingSystemImage?: string;
    titleUnderline?: 'dotted';
    systemImageSize?: number;
    systemImageColor?: GlassProps['tint'];
    symbolEffect?: import("@thestralui/helpers-thestralui/ControlSymbol").SymbolEffect;
    compactHeight?: number;
    compactWidth?: number;
    matchRowHeight?: boolean;
    imagePlacement?: 'leading' | 'trailing' | 'top';
    'aria-pressed'?: boolean;
    contentSizeCategory?: 'accessibilityExtraExtraExtraLarge';
    shape?: 'capsule' | 'roundedRectangle' | 'circle';
    materialAppearance?: 'light' | 'dark';
    highlightedTint?: GlassProps['tint'];
    prominent?: boolean;
    filled?: boolean;
    foregroundColor?: GlassProps['tint'];
    disabledForegroundColor?: GlassProps['tint'];
    menu?: readonly MenuItem[];
    menuTrigger?: 'press' | 'longPress';
    menuSelection?: 'single';
    onMenuOpenChange?: (open: boolean) => void;
    onPress?: () => void;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "accessibilityActions" | "accessibilityElementsHidden" | "accessibilityHint" | "accessibilityIgnoresInvertColors" | "accessibilityLabel" | "accessibilityLabelledBy" | "accessibilityLanguage" | "accessibilityLargeContentTitle" | "accessibilityLiveRegion" | "accessibilityRespondsToUserInteraction" | "accessibilityRole" | "accessibilityShowsLargeContentViewer" | "accessibilityState" | "accessibilityValue" | "accessibilityViewIsModal" | "accessible" | "animatedBy" | "aria-busy" | "aria-checked" | "aria-disabled" | "aria-expanded" | "aria-hidden" | "aria-label" | "aria-labelledby" | "aria-live" | "aria-modal" | "aria-pressed" | "aria-selected" | "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "aria-valuetext" | "asChild" | "buttonVariant" | "className" | "collapsable" | "collapsableChildren" | "compactHeight" | "compactWidth" | "container" | "contentSizeCategory" | "dangerouslySetInnerHTML" | "debug" | "delayLongPress" | "delayPressIn" | "delayPressOut" | "disableClassName" | "disableNativeStyle" | "disableOptimization" | "disabled" | "disabledForegroundColor" | "experimental_accessibilityOrder" | "filled" | "filterChip" | "forceStyle" | "foregroundColor" | "group" | "hasTVPreferredFocus" | "highlightedTint" | "hitSlop" | "htmlFor" | "id" | "imagePlacement" | "importantForAccessibility" | "leadingSystemImage" | "matchRowHeight" | "materialAppearance" | "menu" | "menuSelection" | "menuTrigger" | "name" | "nativeBackgroundAndroid" | "nativeForegroundAndroid" | "nativeID" | "needsOffscreenAlphaCompositing" | "nextFocusDown" | "nextFocusForward" | "nextFocusLeft" | "nextFocusRight" | "nextFocusUp" | "onAccessibilityAction" | "onAccessibilityEscape" | "onAccessibilityTap" | "onBeforeInput" | "onBlur" | "onBlurCapture" | "onChange" | "onClickCapture" | "onContextMenu" | "onCopy" | "onCut" | "onDoubleClick" | "onDrag" | "onDragEnd" | "onDragEnter" | "onDragLeave" | "onDragOver" | "onDragStart" | "onDrop" | "onFocus" | "onFocusCapture" | "onGotPointerCapture" | "onGotPointerCaptureCapture" | "onHoverIn" | "onHoverOut" | "onInput" | "onKeyDown" | "onKeyDownCapture" | "onKeyUp" | "onKeyUpCapture" | "onLayout" | "onLostPointerCapture" | "onLostPointerCaptureCapture" | "onMagicTap" | "onMenuOpenChange" | "onMouseDown" | "onMouseEnter" | "onMouseLeave" | "onMouseMove" | "onMouseOut" | "onMouseOver" | "onMouseUp" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onPaste" | "onPointerCancel" | "onPointerCancelCapture" | "onPointerDown" | "onPointerDownCapture" | "onPointerEnter" | "onPointerEnterCapture" | "onPointerLeave" | "onPointerLeaveCapture" | "onPointerMove" | "onPointerMoveCapture" | "onPointerOut" | "onPointerOutCapture" | "onPointerOver" | "onPointerOverCapture" | "onPointerUp" | "onPointerUpCapture" | "onPress" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScroll" | "onScrollShouldSetResponder" | "onScrollShouldSetResponderCapture" | "onSelectionChangeShouldSetResponder" | "onSelectionChangeShouldSetResponderCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "onTouchCancel" | "onTouchCancelCapture" | "onTouchEnd" | "onTouchEndCapture" | "onTouchMove" | "onTouchMoveCapture" | "onTouchStart" | "onTouchStartCapture" | "onWheel" | "opaqueTint" | "pressRetentionOffset" | "prominent" | "ref" | "removeClippedSubviews" | "render" | "renderToHardwareTextureAndroid" | "role" | "screenReaderFocusable" | "shape" | "shouldRasterizeIOS" | "size" | "style" | "surface" | "symbolEffect" | "systemImage" | "systemImageColor" | "systemImageSize" | "tabIndex" | "target" | "testID" | "theme" | "themeShallow" | "tint" | "title" | "titleUnderline" | "typographyRole" | "untilMeasured" | keyof {
    children?: import("react").ReactNode;
    rel?: string;
    download?: boolean | string;
} | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
import type { MenuItem } from './menuModel.js';
type ButtonProps = Omit<GlassButtonProps, 'menu' | 'menuTrigger' | 'menuSelection'>;
export type PullDownButtonProps = Omit<ButtonProps, 'items'> & {
    items: readonly MenuItem[];
};
export declare function PullDownButton({ items, ...props }: PullDownButtonProps): import("react").JSX.Element;
export type PopUpOption = {
    value: string;
    title: string;
    systemImage?: string;
    disabled?: boolean;
};
export type PopUpButtonProps = ButtonProps & {
    value: string;
    options: readonly PopUpOption[];
    onValueChange: (value: string) => void;
};
export declare function PopUpButton({ value, options, onValueChange, ...props }: PopUpButtonProps): import("react").JSX.Element;
export declare function Map(props: MapProps): import("react").JSX.Element;
//# sourceMappingURL=sameStyle.native.d.ts.map