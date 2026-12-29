import type * as Device from 'react-native';
import { nativeHost as Native } from '@thestralui/native/rendering/primitives.native';
export * from '@thestralui/web/input/responder/index';
export { View, Text } from './Hosts.js';
export declare const Animated: typeof Device.Animated;
export declare const Dimensions: typeof Device.Dimensions;
export declare const Keyboard: typeof Device.Keyboard;
export declare const Linking: typeof Device.Linking;
export declare const Platform: typeof Device.Platform;
export declare const StyleSheet: typeof Device.StyleSheet;
export type { DisplayMetrics } from '@thestralui/web/environment/visual-dimensions';
export type PressResponderConfig = Partial<Pick<Native.PressabilityConfig, 'cancelable' | 'disabled' | 'delayLongPress' | 'onLongPress' | 'onPress' | 'onPressMove'>> & {
    delayPressStart?: number;
    delayPressEnd?: number;
    onPressStart?: Native.PressabilityConfig['onPressIn'];
    onPressEnd?: Native.PressabilityConfig['onPressOut'];
    onPressChange?: (active: boolean) => void;
};
export declare function useResponderEvents(_hostRef: unknown, config?: Native.GestureResponderHandlers): Native.GestureResponderHandlers;
export declare function usePressEvents(_hostRef: unknown, config?: PressResponderConfig): Readonly<{
    onBlur: (event: Device.BlurEvent) => void;
    onClick: (event: Device.GestureResponderEvent) => void;
    onFocus: (event: Device.FocusEvent) => void;
    onMouseEnter?: ((event: Device.MouseEvent) => void) | undefined;
    onMouseLeave?: ((event: Device.MouseEvent) => void) | undefined;
    onPointerEnter?: ((event: Device.PointerEvent) => void) | undefined;
    onPointerLeave?: ((event: Device.PointerEvent) => void) | undefined;
    onResponderGrant: (event: Device.GestureResponderEvent) => void | boolean;
    onResponderMove: (event: Device.GestureResponderEvent) => void;
    onResponderRelease: (event: Device.GestureResponderEvent) => void;
    onResponderTerminate: (event: Device.GestureResponderEvent) => void;
    onResponderTerminationRequest: () => boolean;
    onStartShouldSetResponder: () => boolean;
}> | null;
export declare const PanResponder: (() => null) & {
    create: (options: Native.PanResponderCallbacks) => Native.PanResponderInstance;
};
export declare const Pressable: typeof Device.Pressable;
export declare const ActivityIndicator: typeof Device.ActivityIndicator;
export declare const Switch: typeof Device.Switch;
export declare const TextInput: typeof Device.TextInput;
export declare const ScrollView: typeof Device.ScrollView;
export declare const Image: typeof Device.Image;
//# sourceMappingURL=index.native.d.ts.map