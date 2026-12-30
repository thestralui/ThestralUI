import type { InputHTMLAttributes, RefAttributes, ReactElement, SyntheticEvent } from 'react';
import type { ImageProps, PressableProps, ScrollViewProps, SwitchProps, ViewProps } from './control-props.js';
type BrowserViewProps = Pick<ViewProps, 'accessibilityLabel' | 'id' | 'nativeID' | 'onLayout' | 'style' | 'testID'>;
type ScrollHost = HTMLElement & {
    scrollTo(options?: {
        x?: number;
        y?: number;
        animated?: boolean;
    }): void;
    scrollToEnd(options?: {
        animated?: boolean;
    }): void;
    getScrollableNode(): HTMLElement;
    getInnerViewNode(): HTMLElement;
};
type InputHost = HTMLInputElement | HTMLTextAreaElement;
export declare const Pressable: {
    (): null;
    (props: Omit<BrowserViewProps, "style"> & Pick<PressableProps, "accessibilityRole" | "accessibilityState" | "aria-disabled" | "children" | "delayLongPress" | "disabled" | "onBlur" | "onFocus" | "onHoverIn" | "onHoverOut" | "onLongPress" | "onPressIn" | "onPressMove" | "onPressOut" | "style"> & {
        onPress?: (event: SyntheticEvent<HTMLElement>) => void;
    } & RefAttributes<HTMLElement>): ReactElement;
};
export declare const ScrollView: {
    (): null;
    (props: BrowserViewProps & Pick<ScrollViewProps, "centerContent" | "children" | "contentContainerStyle" | "horizontal" | "onContentSizeChange" | "onScroll" | "pagingEnabled" | "scrollEnabled" | "scrollEventThrottle" | "showsHorizontalScrollIndicator" | "showsVerticalScrollIndicator" | "stickyHeaderIndices"> & RefAttributes<ScrollHost>): ReactElement;
};
export declare const Image: {
    (): null;
    (props: Omit<BrowserViewProps, "style"> & Pick<{
        blurRadius?: number;
        defaultSource?: import("../rendering/Image/types.js").Source;
        draggable?: boolean;
        onError?: (e: any) => void;
        onLayout?: (e: any) => void;
        onLoad?: (e: any) => void;
        onLoadEnd?: (e: any) => void;
        onLoadStart?: (e: any) => void;
        onProgress?: (e: any) => void;
        resizeMode?: import("../rendering/Image/types.js").ResizeMode;
        source?: import("../rendering/Image/types.js").Source;
        style?: import("../rendering/types.js").GenericStyleProp<import("../rendering/Image/types.js").ImageStyle> | undefined;
    } & {
        children?: React.ReactNode;
        dir?: 'ltr' | 'rtl';
        focusable?: boolean | null;
        lang?: string;
        nativeID?: string | null;
        onBlur?: (e: any) => void;
        onClick?: (e: any) => void;
        onClickCapture?: (e: any) => void;
        onContextMenu?: (e: any) => void;
        onFocus?: (e: any) => void;
        onKeyDown?: (e: any) => void;
        onKeyUp?: (e: any) => void;
        onLayout?: (e: import("../rendering/types.js").LayoutEvent) => void;
        onMoveShouldSetResponder?: (e: any) => boolean;
        onMoveShouldSetResponderCapture?: (e: any) => boolean;
        onResponderEnd?: (e: any) => void;
        onResponderGrant?: (e: any) => void | boolean;
        onResponderMove?: (e: any) => void;
        onResponderReject?: (e: any) => void;
        onResponderRelease?: (e: any) => void;
        onResponderStart?: (e: any) => void;
        onResponderTerminate?: (e: any) => void;
        onResponderTerminationRequest?: (e: any) => boolean;
        onScrollShouldSetResponder?: (e: any) => boolean;
        onScrollShouldSetResponderCapture?: (e: any) => boolean;
        onSelectionChangeShouldSetResponder?: (e: any) => boolean;
        onSelectionChangeShouldSetResponderCapture?: (e: any) => boolean;
        onStartShouldSetResponder?: (e: any) => boolean;
        onStartShouldSetResponderCapture?: (e: any) => boolean;
        pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
        style?: import("../rendering/types.js").GenericStyleProp<import("../rendering/View/types.js").ViewStyle> | undefined;
        testID?: string | null;
        dataSet?: object | null;
        onMouseDown?: (e: any) => void;
        onMouseEnter?: (e: any) => void;
        onMouseLeave?: (e: any) => void;
        onMouseMove?: (e: any) => void;
        onMouseOver?: (e: any) => void;
        onMouseOut?: (e: any) => void;
        onMouseUp?: (e: any) => void;
        onScroll?: (e: any) => void;
        onTouchCancel?: (e: any) => void;
        onTouchCancelCapture?: (e: any) => void;
        onTouchEnd?: (e: any) => void;
        onTouchEndCapture?: (e: any) => void;
        onTouchMove?: (e: any) => void;
        onTouchMoveCapture?: (e: any) => void;
        onTouchStart?: (e: any) => void;
        onTouchStartCapture?: (e: any) => void;
        onWheel?: (e: any) => void;
        href?: string | null;
        hrefAttrs?: {
            download?: boolean | null;
            rel?: string | null;
            target?: string | null;
        } | null;
    } & import("../rendering/View/types.js").AccessibilityProps & RefAttributes<import("react").ForwardRefExoticComponent<{
        children?: React.ReactNode;
        dir?: 'ltr' | 'rtl';
        focusable?: boolean | null;
        lang?: string;
        nativeID?: string | null;
        onBlur?: (e: any) => void;
        onClick?: (e: any) => void;
        onClickCapture?: (e: any) => void;
        onContextMenu?: (e: any) => void;
        onFocus?: (e: any) => void;
        onKeyDown?: (e: any) => void;
        onKeyUp?: (e: any) => void;
        onLayout?: (e: import("../rendering/types.js").LayoutEvent) => void;
        onMoveShouldSetResponder?: (e: any) => boolean;
        onMoveShouldSetResponderCapture?: (e: any) => boolean;
        onResponderEnd?: (e: any) => void;
        onResponderGrant?: (e: any) => void | boolean;
        onResponderMove?: (e: any) => void;
        onResponderReject?: (e: any) => void;
        onResponderRelease?: (e: any) => void;
        onResponderStart?: (e: any) => void;
        onResponderTerminate?: (e: any) => void;
        onResponderTerminationRequest?: (e: any) => boolean;
        onScrollShouldSetResponder?: (e: any) => boolean;
        onScrollShouldSetResponderCapture?: (e: any) => boolean;
        onSelectionChangeShouldSetResponder?: (e: any) => boolean;
        onSelectionChangeShouldSetResponderCapture?: (e: any) => boolean;
        onStartShouldSetResponder?: (e: any) => boolean;
        onStartShouldSetResponderCapture?: (e: any) => boolean;
        pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
        style?: import("../rendering/types.js").GenericStyleProp<import("../rendering/View/types.js").ViewStyle> | undefined;
        testID?: string | null;
        dataSet?: object | null;
        onMouseDown?: (e: any) => void;
        onMouseEnter?: (e: any) => void;
        onMouseLeave?: (e: any) => void;
        onMouseMove?: (e: any) => void;
        onMouseOver?: (e: any) => void;
        onMouseOut?: (e: any) => void;
        onMouseUp?: (e: any) => void;
        onScroll?: (e: any) => void;
        onTouchCancel?: (e: any) => void;
        onTouchCancelCapture?: (e: any) => void;
        onTouchEnd?: (e: any) => void;
        onTouchEndCapture?: (e: any) => void;
        onTouchMove?: (e: any) => void;
        onTouchMoveCapture?: (e: any) => void;
        onTouchStart?: (e: any) => void;
        onTouchStartCapture?: (e: any) => void;
        onWheel?: (e: any) => void;
        href?: string | null;
        hrefAttrs?: {
            download?: boolean | null;
            rel?: string | null;
            target?: string | null;
        } | null;
    } & import("../rendering/View/types.js").AccessibilityProps & RefAttributes<HTMLElement & import("../rendering/types.js").PlatformMethods>> & {
        displayName: string;
    }>, "blurRadius" | "defaultSource" | "onLoadEnd" | "onLoadStart" | "resizeMode" | "style"> & {
        source?: Exclude<ImageProps['source'], readonly unknown[]> | string;
        onLoad?: (event: {
            nativeEvent: Event;
        }) => void;
        onError?: (event: {
            nativeEvent: {
                error: string;
            };
        }) => void;
    } & RefAttributes<HTMLElement>): ReactElement;
};
export declare const ActivityIndicator: {
    (): null;
    (props: BrowserViewProps & {
        animating?: boolean;
        color?: string;
        hidesWhenStopped?: boolean;
        size?: 'small' | 'large' | number;
    } & RefAttributes<HTMLElement>): ReactElement;
};
export declare const TextInput: {
    (): null;
    (props: Pick<InputHTMLAttributes<InputHost>, "autoComplete" | "autoFocus" | "defaultValue" | "disabled" | "inputMode" | "maxLength" | "onBlur" | "onChange" | "onFocus" | "placeholder" | "readOnly" | "value"> & Pick<ViewProps, "accessibilityLabel" | "id" | "style" | "testID"> & {
        editable?: boolean;
        multiline?: boolean;
        secureTextEntry?: boolean;
        onChangeText?: (text: string) => void;
    } & RefAttributes<InputHost>): ReactElement;
};
export declare const Switch: {
    (): null;
    (props: Pick<SwitchProps, "accessibilityLabel" | "accessibilityState" | "aria-disabled" | "disabled" | "id" | "onValueChange" | "style" | "testID" | "thumbColor" | "trackColor" | "value"> & {
        onChange?: (event: {
            nativeEvent: {
                value: boolean;
                target: EventTarget | null;
            };
        }) => void;
    } & RefAttributes<HTMLElement>): ReactElement;
};
export {};
//# sourceMappingURL=controls.d.ts.map