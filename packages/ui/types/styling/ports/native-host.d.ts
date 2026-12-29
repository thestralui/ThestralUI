import type { TextInputProps as InputProps } from '../types/native/legacy.js';
import type { observePreferences } from '../../runtime/ports/device-preferences.js';
import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets';
import type { Links } from '@thestralui/contracts/device/links';
import type { GestureResponderHandlers } from '../types/native/index.js';
import type { PanResponderConfig } from './pan.js';
import type { presentAlert } from '../../runtime/ports/alerts.js';
import type { createFrameClock } from '../../runtime/ports/device-frames.js';
import type { ComponentType, RefAttributes } from 'react';
import type { ViewProps, ViewInstance, ViewStyle, TextProps, TextInputInstance, ScrollViewProps, ScrollViewInstance, StyleProp, ImageType, PressableProps, SwitchProps, ColorValue } from '../types/native/index.js';
export type { AccessibilityActionEvent, ColorValue, GestureResponderEvent, ImageLoadEvent, LayoutChangeEvent, LayoutRectangle, NativeScrollEvent, NativeSyntheticEvent, PanResponderGestureState, PressableProps, ScrollViewInstance, ScrollViewProps, StyleProp, TextLayoutEvent, TextProps, TextStyle, ViewInstance, ViewProps, ViewStyle, } from '../types/native/index.js';
type Host<P, H = ViewInstance> = (props: P & RefAttributes<H>) => React.ReactNode;
export type View = ViewInstance;
export declare let View: Host<ViewProps>;
export declare let Image: ImageType;
export type TextInputProps = InputProps & Pick<ViewProps, 'nextFocusUp' | 'nextFocusDown' | 'nextFocusForward' | 'nextFocusLeft' | 'nextFocusRight'>;
export declare let Text: Host<TextProps>;
export declare let TextInput: Host<TextInputProps, TextInputInstance> & {
    State?: {
        currentlyFocusedInput?(): ViewInstance | null | undefined;
    };
};
export declare let ScrollView: Host<ScrollViewProps, ScrollViewInstance>;
export declare let Pressable: Host<PressableProps>;
export declare let Switch: Host<SwitchProps>;
export declare let RefreshControl: ComponentType<{
    refreshing: boolean;
    onRefresh(): void;
}>;
export declare let ActivityIndicator: ComponentType<ViewProps & {
    color?: ColorValue | null;
    size?: 'small' | 'large' | number;
    animating?: boolean;
    hidesWhenStopped?: boolean;
}>;
export declare let Platform: {
    OS: 'android' | 'ios' | 'web';
    Version: string | number;
    isPad?: boolean;
    isTV?: boolean;
};
export declare let I18nManager: {
    isRTL: boolean;
    doLeftAndRightSwapInRTL?: boolean;
};
export declare let PixelRatio: {
    get(): number;
    getFontScale(): number;
    roundToNearestPixel(n: number): number;
};
export declare let findNodeHandle: (node: unknown) => number | null;
export declare let StyleSheet: {
    flatten<T>(style?: StyleProp<T>): Exclude<T, StyleProp<never> | readonly unknown[]> | undefined;
    hairlineWidth: number;
    absoluteFill: ViewStyle;
};
export declare let Appearance: {
    getColorScheme?(): string | null | undefined;
};
export declare let PlatformColor: (...names: string[]) => ColorValue;
export declare let processColor: (color?: ColorValue) => number | object | null | undefined;
export declare let useColorScheme: () => 'light' | 'dark' | null;
type DimensionsValue = {
    width: number;
    height: number;
    scale: number;
    fontScale: number;
};
export declare let Dimensions: {
    get(key: 'window' | 'screen'): DimensionsValue;
    addEventListener(name: 'change', receive: (event: {
        window: DimensionsValue;
        screen: DimensionsValue;
    }) => void): {
        remove(): void;
    };
};
export declare let useWindowDimensions: () => DimensionsValue;
export declare let AccessibilityInfo: ReturnType<Parameters<typeof observePreferences>[2]> & {
    addEventListener(event: string, receive: (enabled: boolean) => void): {
        remove(): void;
    };
    isScreenReaderEnabled(): Promise<boolean>;
    announceForAccessibility(text: string): void;
    sendAccessibilityEvent(target: unknown, event: string): void;
};
export declare let Alert: ReturnType<Parameters<typeof presentAlert>[6]> & {
    alert(title: string): void;
};
export declare let AppState: ReturnType<Parameters<typeof createFrameClock>[2]>;
export declare let Animated: {
    View: typeof View;
};
export declare let DeviceInfo: {
    getConstants(): {
        isEdgeToEdge?: boolean;
    };
};
export declare let Linking: Links;
export declare let StatusBar: {
    currentHeight?: number;
};
export declare let UIManager: {
    hasViewManagerConfig?(name: string): boolean;
};
export declare let Keyboard: {
    dismiss(): void;
    metrics(): KeyboardMetrics | undefined;
    addListener(name: 'keyboardWillShow' | 'keyboardWillHide' | 'keyboardDidShow' | 'keyboardDidHide' | 'keyboardDidChangeFrame', listener: (event: {
        endCoordinates: KeyboardMetrics;
    }) => void): {
        remove(): void;
    };
};
export declare let PanResponder: {
    create(config: PanResponderConfig): {
        panHandlers: GestureResponderHandlers;
    };
};
export declare function bindStylingPortsNativeHost(host: {
    View: typeof View;
    Image: typeof Image;
    Text: typeof Text;
    TextInput: typeof TextInput;
    ScrollView: typeof ScrollView;
    Pressable: typeof Pressable;
    Switch: typeof Switch;
    RefreshControl: typeof RefreshControl;
    ActivityIndicator: typeof ActivityIndicator;
    Platform: typeof Platform;
    I18nManager: typeof I18nManager;
    PixelRatio: typeof PixelRatio;
    findNodeHandle: typeof findNodeHandle;
    StyleSheet: typeof StyleSheet;
    Appearance: typeof Appearance;
    PlatformColor: typeof PlatformColor;
    processColor: typeof processColor;
    useColorScheme: typeof useColorScheme;
    Dimensions: typeof Dimensions;
    useWindowDimensions: typeof useWindowDimensions;
    AccessibilityInfo: typeof AccessibilityInfo;
    Alert: typeof Alert;
    AppState: typeof AppState;
    Animated: typeof Animated;
    DeviceInfo: typeof DeviceInfo;
    Linking: typeof Linking;
    StatusBar: typeof StatusBar;
    UIManager: typeof UIManager;
    Keyboard: typeof Keyboard;
    PanResponder: typeof PanResponder;
}): void;
//# sourceMappingURL=native-host.d.ts.map