export * from '@thestralui/react-native-use-responder-events';
export { usePressEvents } from '@thestralui/react-native-use-pressable';
export { View, Text } from './Hosts.js';
import type { SyntheticEvent } from 'react';
type PressHandler = (event: SyntheticEvent<HTMLElement>) => void;
export type PressResponderConfig = {
    cancelable?: boolean | null;
    disabled?: boolean | null;
    delayLongPress?: number | null;
    delayPressStart?: number | null;
    delayPressEnd?: number | null;
    onPress?: PressHandler;
    onLongPress?: PressHandler;
    onPressMove?: PressHandler;
    onPressStart?: PressHandler;
    onPressEnd?: PressHandler;
    onPressChange?: (active: boolean) => void;
};
export * from './Dimensions.js';
export declare const Platform: {
    OS: string;
    select(obj: any): any;
};
export declare const StyleSheet: {
    create(obj: any): any;
};
export { Pressable, ScrollView, Image, ActivityIndicator, TextInput, Switch, } from './Controls.js';
export declare const Animated: {
    View: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").ViewProps, "children"> & {
        children?: import("react").ReactNode;
    }, import("@thestralui/web").ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "children"> & {
        children?: import("react").ReactNode;
    }, import("@thestralui/web").StackStyleBase>;
    Text: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, "children"> & {
        children?: import("react").ReactNode;
    }, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, "children"> & {
        children?: import("react").ReactNode;
    }, import("@thestralui/web").TextStylePropsBase>;
};
export declare const PanResponder: () => null;
export declare const Keyboard: {};
export declare const Linking: {};
//# sourceMappingURL=index.d.ts.map