import type { FunctionComponent, InputHTMLAttributes, RefAttributes } from 'react';
import type { ImageProps, PressableProps, ScrollViewProps, SwitchProps, ViewProps } from '@thestralui/react-native-types';
type BrowserControl<Props, Host = HTMLElement> = FunctionComponent<Props & RefAttributes<Host>>;
type BrowserViewProps = Pick<ViewProps, 'accessibilityLabel' | 'id' | 'nativeID' | 'onLayout' | 'style' | 'testID'>;
type BrowserPressableProps = Omit<BrowserViewProps, 'style'> & Pick<PressableProps, 'accessibilityRole' | 'accessibilityState' | 'aria-disabled' | 'children' | 'delayLongPress' | 'disabled' | 'onBlur' | 'onFocus' | 'onHoverIn' | 'onHoverOut' | 'onLongPress' | 'onPress' | 'onPressIn' | 'onPressMove' | 'onPressOut' | 'style'>;
export declare const Pressable: BrowserControl<BrowserPressableProps>;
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
type BrowserScrollProps = BrowserViewProps & Pick<ScrollViewProps, 'children' | 'centerContent' | 'contentContainerStyle' | 'horizontal' | 'onContentSizeChange' | 'onScroll' | 'pagingEnabled' | 'scrollEnabled' | 'scrollEventThrottle' | 'showsHorizontalScrollIndicator' | 'showsVerticalScrollIndicator' | 'stickyHeaderIndices'>;
export declare const ScrollView: BrowserControl<BrowserScrollProps, ScrollHost>;
type BrowserImageProps = Omit<BrowserViewProps, 'style'> & Pick<ImageProps, 'blurRadius' | 'defaultSource' | 'onLoadStart' | 'onLoadEnd' | 'resizeMode' | 'style'> & {
    source?: Exclude<ImageProps['source'], readonly unknown[]> | string;
    onLoad?: (event: {
        nativeEvent: Event;
    }) => void;
    onError?: (event: {
        nativeEvent: {
            error: string;
        };
    }) => void;
};
export declare const Image: BrowserControl<BrowserImageProps>;
export declare const ActivityIndicator: BrowserControl<BrowserViewProps & {
    animating?: boolean;
    color?: string;
    hidesWhenStopped?: boolean;
    size?: 'small' | 'large' | number;
}>;
type InputHost = HTMLInputElement | HTMLTextAreaElement;
type BrowserInputProps = Pick<InputHTMLAttributes<InputHost>, 'autoFocus' | 'autoComplete' | 'defaultValue' | 'disabled' | 'inputMode' | 'maxLength' | 'onBlur' | 'onChange' | 'onFocus' | 'placeholder' | 'readOnly' | 'value'> & Pick<ViewProps, 'accessibilityLabel' | 'testID' | 'style' | 'id'> & {
    editable?: boolean;
    multiline?: boolean;
    secureTextEntry?: boolean;
    onChangeText?: (text: string) => void;
};
export declare const TextInput: BrowserControl<BrowserInputProps, InputHost>;
type BrowserSwitchProps = Pick<SwitchProps, 'testID' | 'id' | 'accessibilityLabel' | 'accessibilityState' | 'aria-disabled' | 'disabled' | 'style' | 'value' | 'onValueChange' | 'trackColor' | 'thumbColor'> & {
    onChange?: (event: {
        nativeEvent: {
            value: boolean;
            target: EventTarget | null;
        };
    }) => void;
};
export declare const Switch: BrowserControl<BrowserSwitchProps>;
export {};
//# sourceMappingURL=Controls.d.ts.map