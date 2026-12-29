import { normalizeColor } from '../rendering/dom';
import { useWindowDimensions } from '../environment/useWindowDimensions/index';
export declare const navigation: {
    I18nManager: {
        readonly isRTL: boolean;
    };
    normalizeColor: typeof normalizeColor;
    Platform: {
        OS: string;
        select: (obj: any) => any;
        isTesting: boolean;
    };
    StyleSheet: ((styles: import("./without-animated").GenericStyleProp<object>, options?: {
        writingDirection: 'ltr' | 'rtl';
    }) => [string, {
        [x: string]: unknown;
    } | null]) & {
        absoluteFill: {
            position: 'absolute';
            left: number;
            right: number;
            top: number;
            bottom: number;
        };
        absoluteFillObject: {
            position: 'absolute';
            left: number;
            right: number;
            top: number;
            bottom: number;
        };
        create: <const T extends { [K in keyof T]: object | null | undefined; }>(styles: T) => T;
        compose: <T, U>(style1: T, style2: U) => T | U | [T, U];
        flatten: typeof import(".").flattenStyle;
        getSheet: () => {
            id: string;
            textContent: string;
        };
        hairlineWidth: number;
    };
    Pressable: import("react").NamedExoticComponent<Omit<import("../rendering/View/types").ViewProps, "children" | "style"> & {
        children?: React.ReactNode | ((state: import("../input/Pressable/index").StateCallbackType) => React.ReactNode);
        delayLongPress?: number | null;
        delayPressIn?: number | null;
        delayPressOut?: number | null;
        disabled?: boolean | null;
        onHoverIn?: import("../input/useHover").HoverEventsConfig['onHoverStart'];
        onHoverOut?: import("../input/useHover").HoverEventsConfig['onHoverEnd'];
        onLayout?: import("../rendering/View/types").ViewProps['onLayout'];
        onLongPress?: import("./without-animated").PressResponderConfig['onLongPress'];
        onPress?: import("./without-animated").PressResponderConfig['onPress'];
        onPressIn?: import("./without-animated").PressResponderConfig['onPressStart'];
        onPressMove?: import("./without-animated").PressResponderConfig['onPressMove'];
        onPressOut?: import("./without-animated").PressResponderConfig['onPressEnd'];
        style?: (import("../rendering/types").GenericStyleProp<import("../rendering/View/types").ViewStyle> | undefined) | ((state: import("../input/Pressable/index").StateCallbackType) => import("../rendering/types").GenericStyleProp<import("../rendering/View/types").ViewStyle> | undefined);
        testOnly_hovered?: boolean | null;
        testOnly_pressed?: boolean | null;
    } & import("react").RefAttributes<HTMLElement>> & {
        displayName: string;
    };
    ScrollView: import("react").ForwardRefExoticComponent<Omit<any, "ref"> & import("react").RefAttributes<import(".").ScrollViewRef>> & {
        displayName: string;
    };
    Text: import("react").ForwardRefExoticComponent<{
        accessibilityRole?: 'button' | 'header' | 'heading' | 'label' | 'link' | 'listitem' | 'none' | 'text';
        dir?: 'auto' | 'ltr' | 'rtl';
        lang?: string;
        numberOfLines?: number | null;
        onPress?: (e: any) => void;
        selectable?: boolean;
        style?: import("../rendering/types").GenericStyleProp<import("../rendering/Text/types").TextStyle> | undefined;
        testID?: string | null;
    } & Omit<import("../rendering/View/types").ViewProps, "accessibilityRole" | "dir" | "style"> & import("react").RefAttributes<HTMLElement & import("../rendering/types").PlatformMethods>> & {
        displayName: string;
    };
    TextInput: import("react").ForwardRefExoticComponent<{
        showSoftInputOnFocus?: boolean;
        caretHidden?: boolean;
        autoCapitalize?: 'characters' | 'none' | 'sentences' | 'words';
        autoComplete?: string | null;
        autoCompleteType?: string | null;
        autoCorrect?: boolean | null;
        autoFocus?: boolean | null;
        blurOnSubmit?: boolean | null;
        clearTextOnFocus?: boolean | null;
        defaultValue?: string | null;
        rows?: number | null;
        readOnly?: boolean | null;
        dir?: 'auto' | 'ltr' | 'rtl' | null;
        disabled?: boolean | null;
        editable?: boolean | null;
        enterKeyHint?: 'done' | 'enter' | 'next' | 'search' | 'send';
        inputMode?: 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';
        inputAccessoryViewID?: string | null;
        keyboardType?: 'default' | 'email-address' | 'number-pad' | 'decimal-pad' | 'numbers-and-punctuation' | 'numeric' | 'phone-pad' | 'search' | 'url' | 'web-search';
        maxLength?: number | null;
        multiline?: boolean | null;
        numberOfLines?: number | null;
        onChange?: (e: any) => void;
        onChangeText?: (e: string) => void;
        onContentSizeChange?: (e: any) => void;
        onEndEditing?: (e: any) => void;
        onKeyPress?: (e: any) => void;
        onSelectionChange?: (e: any) => void;
        onScroll?: (e: any) => void;
        onSubmitEditing?: (e: any) => void;
        placeholder?: string | null;
        placeholderTextColor?: import("../rendering/types").ColorValue | null;
        returnKeyType?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
        secureTextEntry?: boolean | null;
        selectTextOnFocus?: boolean | null;
        selection?: {
            start: number;
            end?: number;
        };
        selectionColor?: import("../rendering/types").ColorValue | null;
        spellCheck?: boolean | null;
        style?: import("../rendering/types").GenericStyleProp<import("../rendering/TextInput/types").TextInputStyle> | undefined;
        value?: string | null;
    } & Omit<import("../rendering/View/types").ViewProps, "dir" | "style"> & import("react").RefAttributes<HTMLElement & import("../rendering/types").PlatformMethods>> & {
        displayName: string;
        State: {
            _currentlyFocusedNode: object | null;
            currentlyFocusedField(): object | null;
            focusTextInput(textFieldNode: object | null): void;
            blurTextInput(textFieldNode: object | null): void;
        };
    };
    View: import("react").ForwardRefExoticComponent<{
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
        onLayout?: (e: import("../rendering/types").LayoutEvent) => void;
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
        style?: import("../rendering/types").GenericStyleProp<import("../rendering/View/types").ViewStyle> | undefined;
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
    } & import("../rendering/View/types").AccessibilityProps & import("react").RefAttributes<HTMLElement & import("../rendering/types").PlatformMethods>> & {
        displayName: string;
    };
    useWindowDimensions: typeof useWindowDimensions;
};
