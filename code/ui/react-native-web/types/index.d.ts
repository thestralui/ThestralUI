import type { ComponentType, InputHTMLAttributes, RefAttributes } from 'react';
import type { ImageProps, PressableProps, ScrollViewProps, SwitchProps, ViewProps } from '@thestralui/react-native-types';
export * from '@thestralui/react-native-use-responder-events';
export * from '@thestralui/react-native-use-pressable';
export { View, Text } from '@thestralui/web';
export * from './Dimensions.js';
export declare const Platform: {
    OS: string;
    select(obj: any): any;
};
export declare const StyleSheet: {
    create(obj: any): any;
};
type BrowserControl<Props, Host = HTMLElement> = ComponentType<Props & RefAttributes<Host>>;
export declare const Pressable: BrowserControl<PressableProps>;
export declare const ScrollView: BrowserControl<ScrollViewProps>;
export declare const Switch: BrowserControl<SwitchProps, HTMLInputElement>;
export declare const Image: BrowserControl<ImageProps>;
export declare const ActivityIndicator: BrowserControl<ViewProps & {
    animating?: boolean;
    color?: string;
    hidesWhenStopped?: boolean;
    size?: 'small' | 'large' | number;
}>;
export declare const TextInput: BrowserControl<Omit<InputHTMLAttributes<HTMLInputElement>, 'style'> & Pick<ViewProps, 'accessibilityLabel' | 'testID' | 'style'> & {
    editable?: boolean;
    multiline?: boolean;
    secureTextEntry?: boolean;
    onChangeText?: (text: string) => void;
}, HTMLInputElement | HTMLTextAreaElement>;
export declare const Animated: {
    View: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").ViewProps, import("@thestralui/web").ThestralUIElement, import("@thestralui/web").StackNonStyleProps, import("@thestralui/web").StackStyleBase, {}, {}>;
    Text: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TextProps, import("@thestralui/web").ThestralUITextElement, import("@thestralui/web").TextNonStyleProps, import("@thestralui/web").TextStylePropsBase, {}, {}>;
};
export declare const PanResponder: () => null;
export declare const Keyboard: {};
export declare const Linking: {};
//# sourceMappingURL=index.d.ts.map