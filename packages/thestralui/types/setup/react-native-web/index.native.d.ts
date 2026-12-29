import { nativeHost as Native } from '@thestralui/native/rendering/primitives.native';
export * from '@thestralui/web/input/responder/index';
export { View, Text } from './Hosts.js';
export { Animated, Dimensions, Keyboard, Linking, Platform, StyleSheet, } from '@thestralui/native/rendering/primitives.native';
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
    onBlur: (event: Native.BlurEvent) => void;
    onClick: (event: Native.GestureResponderEvent) => void;
    onFocus: (event: Native.FocusEvent) => void;
    onMouseEnter?: ((event: Native.MouseEvent) => void) | undefined;
    onMouseLeave?: ((event: Native.MouseEvent) => void) | undefined;
    onPointerEnter?: ((event: Native.PointerEvent) => void) | undefined;
    onPointerLeave?: ((event: Native.PointerEvent) => void) | undefined;
    onResponderGrant: (event: Native.GestureResponderEvent) => void | boolean;
    onResponderMove: (event: Native.GestureResponderEvent) => void;
    onResponderRelease: (event: Native.GestureResponderEvent) => void;
    onResponderTerminate: (event: Native.GestureResponderEvent) => void;
    onResponderTerminationRequest: () => boolean;
    onStartShouldSetResponder: () => boolean;
}> | null;
export declare const PanResponder: (() => null) & {
    create: (options: Native.PanResponderCallbacks) => Native.PanResponderInstance;
};
export declare const Pressable: typeof Native.Pressable;
export declare const ActivityIndicator: typeof Native.ActivityIndicator;
export declare const Switch: typeof Native.Switch;
export declare const TextInput: typeof Native.TextInput;
export declare const ScrollView: typeof Native.ScrollView;
export declare const Image: typeof Native.Image;
//# sourceMappingURL=index.native.d.ts.map