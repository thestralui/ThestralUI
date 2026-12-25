import type { ComponentType } from 'react';
import type { ImageResizeMode } from '@thestralui/react-native-types';
import type { ImageProps } from './types.js';
type GetProps<T> = T extends ComponentType<infer P> ? P : never;
export type CreateImageOptions<C extends ComponentType<any>> = {
    /**
     * The underlying image component to use.
     * Can be React Native Image, expo-image, react-native-fast-image, or any compatible component.
     */
    Component: C;
    /**
     * Map objectFit CSS values to the component's resize mode prop.
     * Default maps to React Native's resizeMode.
     */
    mapObjectFitToResizeMode?: (objectFit: string) => string;
    /**
     * The prop name used for resize mode.
     * Default: 'resizeMode' (React Native)
     * expo-image uses: 'contentFit'
     */
    resizeModePropName?: string;
    /**
     * The prop name used for object position.
     * Default: undefined (React Native doesn't support it)
     * expo-image uses: 'contentPosition'
     */
    objectPositionPropName?: string;
    /**
     * Custom source transformation.
     * Useful for expo-image which has a different source format.
     */
    transformSource?: (props: {
        src?: string | number;
        source?: any;
        width?: any;
        height?: any;
    }) => any;
};
/**
 * Create a custom Image component with a pluggable underlying implementation.
 *
 * @example
 * Using with expo-image
 * import { Image as ExpoImage } from 'expo-image'
 * import { createImage } from '@thestralui/image'
 *
 * export const Image = createImage({
 *   Component: ExpoImage,
 *   resizeModePropName: 'contentFit',
 *   objectPositionPropName: 'contentPosition',
 * })
 *
 * Now you get all expo-image props (transition, placeholder, etc.)
 * plus ThestralUI's unified API (src, objectFit, objectPosition)
 * <Image
 *   src="https://example.com/photo.jpg"
 *   objectFit="cover"
 *   transition={300}
 *   placeholder={blurhash}
 * />
 */
export declare function createImage<C extends ComponentType<any>>(options: CreateImageOptions<C>): import("react").FC<Partial<ImageProps>> & {
    getSize: {
        (uri: string): Promise<import("@thestralui/react-native-types").ImageSize>;
        (uri: string, success: (width: number, height: number) => void, failure?: (error: unknown) => void): void;
    };
    getSizeWithHeaders: {
        (uri: string, headers: {
            [$$Key$$: string]: string;
        }): Promise<import("@thestralui/react-native-types").ImageSize>;
        (uri: string, headers: {
            [$$Key$$: string]: string;
        }, success: (width: number, height: number) => void, failure?: (error: unknown) => void): void;
    };
    prefetch: (url: string) => Promise<boolean>;
    prefetchWithMetadata: (url: string, queryRootName: string, rootTag?: import("@thestralui/react-native-types").RootTag | undefined) => Promise<boolean>;
    abortPrefetch: import("@thestralui/react-native-types").ImageAndroid['abortPrefetch'];
    queryCache: (urls: Array<string>) => Promise<{
        [url: string]: 'memory' | 'disk' | 'disk/memory';
    }>;
} & import("react").FC<Omit<import("@thestralui/web").ViewProps, "style"> & {
    style?: import("@thestralui/web").ViewProps['style'] | import("@thestralui/react-native-types").ImageProps['style'];
} & Omit<import("@thestralui/react-native-types").ImageProps, "resizeMode" | "source" | "src" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & {
    src?: string | number;
    source?: import("@thestralui/react-native-types").ImageSourcePropType;
    resizeMode?: ImageResizeMode;
    objectFit?: React.CSSProperties['objectFit'];
    objectPosition?: React.CSSProperties['objectPosition'];
} & Omit<import("react").ImgHTMLAttributes<HTMLImageElement>, "src" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & Omit<import("react").ImgHTMLAttributes<HTMLImageElement>, "height" | "src" | "style" | "width"> & Omit<GetProps<C>, "about" | "accessKey" | "accessibilityActions" | "accessibilityElementsHidden" | "accessibilityHint" | "accessibilityIgnoresInvertColors" | "accessibilityLabel" | "accessibilityLabelledBy" | "accessibilityLanguage" | "accessibilityLargeContentTitle" | "accessibilityLiveRegion" | "accessibilityRespondsToUserInteraction" | "accessibilityRole" | "accessibilityShowsLargeContentViewer" | "accessibilityState" | "accessibilityValue" | "accessibilityViewIsModal" | "accessible" | "alt" | "animatedBy" | "aria-activedescendant" | "aria-atomic" | "aria-autocomplete" | "aria-braillelabel" | "aria-brailleroledescription" | "aria-busy" | "aria-checked" | "aria-colcount" | "aria-colindex" | "aria-colindextext" | "aria-colspan" | "aria-controls" | "aria-current" | "aria-describedby" | "aria-description" | "aria-details" | "aria-disabled" | "aria-dropeffect" | "aria-errormessage" | "aria-expanded" | "aria-flowto" | "aria-grabbed" | "aria-haspopup" | "aria-hidden" | "aria-invalid" | "aria-keyshortcuts" | "aria-label" | "aria-labelledby" | "aria-level" | "aria-live" | "aria-modal" | "aria-multiline" | "aria-multiselectable" | "aria-orientation" | "aria-owns" | "aria-placeholder" | "aria-posinset" | "aria-pressed" | "aria-readonly" | "aria-relevant" | "aria-required" | "aria-roledescription" | "aria-rowcount" | "aria-rowindex" | "aria-rowindextext" | "aria-rowspan" | "aria-selected" | "aria-setsize" | "aria-sort" | "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "aria-valuetext" | "asChild" | "autoCapitalize" | "autoCorrect" | "autoFocus" | "autoSave" | "blurRadius" | "capInsets" | "children" | "className" | "collapsable" | "collapsableChildren" | "container" | "contentEditable" | "contextMenu" | "crossOrigin" | "dangerouslySetInnerHTML" | "datatype" | "debug" | "decoding" | "defaultChecked" | "defaultSource" | "defaultValue" | "delayLongPress" | "delayPressIn" | "delayPressOut" | "dir" | "disableClassName" | "disableNativeStyle" | "disableOptimization" | "disabled" | "draggable" | "enterKeyHint" | "experimental_accessibilityOrder" | "exportparts" | "fadeDuration" | "fetchPriority" | "focusable" | "forceStyle" | "group" | "hasTVPreferredFocus" | "hidden" | "hitSlop" | "htmlFor" | "id" | "importantForAccessibility" | "inert" | "inlist" | "inputMode" | "internal_analyticTag" | "is" | "itemID" | "itemProp" | "itemRef" | "itemScope" | "itemType" | "lang" | "loading" | "loadingIndicatorSource" | "name" | "nativeBackgroundAndroid" | "nativeForegroundAndroid" | "nativeID" | "needsOffscreenAlphaCompositing" | "nextFocusDown" | "nextFocusForward" | "nextFocusLeft" | "nextFocusRight" | "nextFocusUp" | "nonce" | "onAbort" | "onAbortCapture" | "onAccessibilityAction" | "onAccessibilityEscape" | "onAccessibilityTap" | "onAnimationEnd" | "onAnimationEndCapture" | "onAnimationIteration" | "onAnimationIterationCapture" | "onAnimationStart" | "onAnimationStartCapture" | "onAuxClick" | "onAuxClickCapture" | "onBeforeInput" | "onBeforeInputCapture" | "onBeforeToggle" | "onBlur" | "onBlurCapture" | "onCanPlay" | "onCanPlayCapture" | "onCanPlayThrough" | "onCanPlayThroughCapture" | "onChange" | "onChangeCapture" | "onClick" | "onClickCapture" | "onCompositionEnd" | "onCompositionEndCapture" | "onCompositionStart" | "onCompositionStartCapture" | "onCompositionUpdate" | "onCompositionUpdateCapture" | "onContextMenu" | "onContextMenuCapture" | "onCopy" | "onCopyCapture" | "onCut" | "onCutCapture" | "onDoubleClick" | "onDoubleClickCapture" | "onDrag" | "onDragCapture" | "onDragEnd" | "onDragEndCapture" | "onDragEnter" | "onDragEnterCapture" | "onDragExit" | "onDragExitCapture" | "onDragLeave" | "onDragLeaveCapture" | "onDragOver" | "onDragOverCapture" | "onDragStart" | "onDragStartCapture" | "onDrop" | "onDropCapture" | "onDurationChange" | "onDurationChangeCapture" | "onEmptied" | "onEmptiedCapture" | "onEncrypted" | "onEncryptedCapture" | "onEnded" | "onEndedCapture" | "onError" | "onErrorCapture" | "onFocus" | "onFocusCapture" | "onGotPointerCapture" | "onGotPointerCaptureCapture" | "onHoverIn" | "onHoverOut" | "onInput" | "onInputCapture" | "onInvalid" | "onInvalidCapture" | "onKeyDown" | "onKeyDownCapture" | "onKeyPress" | "onKeyPressCapture" | "onKeyUp" | "onKeyUpCapture" | "onLayout" | "onLoad" | "onLoadCapture" | "onLoadEnd" | "onLoadStart" | "onLoadStartCapture" | "onLoadedData" | "onLoadedDataCapture" | "onLoadedMetadata" | "onLoadedMetadataCapture" | "onLongPress" | "onLostPointerCapture" | "onLostPointerCaptureCapture" | "onMagicTap" | "onMouseDown" | "onMouseDownCapture" | "onMouseEnter" | "onMouseLeave" | "onMouseMove" | "onMouseMoveCapture" | "onMouseOut" | "onMouseOutCapture" | "onMouseOver" | "onMouseOverCapture" | "onMouseUp" | "onMouseUpCapture" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onPartialLoad" | "onPaste" | "onPasteCapture" | "onPause" | "onPauseCapture" | "onPlay" | "onPlayCapture" | "onPlaying" | "onPlayingCapture" | "onPointerCancel" | "onPointerCancelCapture" | "onPointerDown" | "onPointerDownCapture" | "onPointerEnter" | "onPointerEnterCapture" | "onPointerLeave" | "onPointerLeaveCapture" | "onPointerMove" | "onPointerMoveCapture" | "onPointerOut" | "onPointerOutCapture" | "onPointerOver" | "onPointerOverCapture" | "onPointerUp" | "onPointerUpCapture" | "onPress" | "onPressIn" | "onPressOut" | "onProgress" | "onProgressCapture" | "onRateChange" | "onRateChangeCapture" | "onReset" | "onResetCapture" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScroll" | "onScrollCapture" | "onScrollEnd" | "onScrollEndCapture" | "onSeeked" | "onSeekedCapture" | "onSeeking" | "onSeekingCapture" | "onSelect" | "onSelectCapture" | "onStalled" | "onStalledCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "onSubmit" | "onSubmitCapture" | "onSuspend" | "onSuspendCapture" | "onTimeUpdate" | "onTimeUpdateCapture" | "onToggle" | "onTouchCancel" | "onTouchCancelCapture" | "onTouchEnd" | "onTouchEndCapture" | "onTouchMove" | "onTouchMoveCapture" | "onTouchStart" | "onTouchStartCapture" | "onTransitionCancel" | "onTransitionCancelCapture" | "onTransitionEnd" | "onTransitionEndCapture" | "onTransitionRun" | "onTransitionRunCapture" | "onTransitionStart" | "onTransitionStartCapture" | "onVolumeChange" | "onVolumeChangeCapture" | "onWaiting" | "onWaitingCapture" | "onWheel" | "onWheelCapture" | "part" | "popover" | "popoverTarget" | "popoverTargetAction" | "prefix" | "pressRetentionOffset" | "progressiveRenderingEnabled" | "property" | "radioGroup" | "referrerPolicy" | "rel" | "removeClippedSubviews" | "render" | "renderToHardwareTextureAndroid" | "resizeMethod" | "resizeMode" | "resizeMultiplier" | "resource" | "results" | "rev" | "role" | "screenReaderFocusable" | "security" | "shouldRasterizeIOS" | "sizes" | "slot" | "source" | "spellCheck" | "src" | "srcSet" | "style" | "suppressContentEditableWarning" | "suppressHydrationWarning" | "tabIndex" | "target" | "testID" | "theme" | "themeShallow" | "tintColor" | "title" | "typeof" | "unselectable" | "untilMeasured" | "useMap" | "vocab" | keyof import("@thestralui/web").StackStyleBase>>;
export {};
//# sourceMappingURL=createImage.d.ts.map