import type { InputHTMLAttributes, RefAttributes, ReactElement, SyntheticEvent } from 'react';
import type { ImageProps, PressableProps, ScrollViewProps, SwitchProps, ViewProps } from '@thestralui/react-native-types';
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
    (props: Omit<BrowserViewProps, "style"> & Pick<ImageProps, "blurRadius" | "defaultSource" | "onLoadEnd" | "onLoadStart" | "resizeMode" | "style"> & {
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
//# sourceMappingURL=Controls.d.ts.map