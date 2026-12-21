import { navigation as web } from '@thestralui/react-native-web-lite/navigation';
import { type ComponentProps, type ComponentPropsWithoutRef, type ComponentRef, type ForwardRefExoticComponent, type RefAttributes, type ReactElement } from 'react';
type Primitives = typeof web;
export declare function useVoiceOver(): boolean;
export declare function PortraitImage({ uri, onError }: {
    uri: string;
    onError: () => void;
}): import("react").DetailedReactHTMLElement<{
    src: string;
    alt: string;
    'aria-hidden': true;
    draggable: false;
    width: number;
    height: number;
    onError: () => void;
    style: {
        display: "block";
        objectFit: "cover";
        width: number;
        height: number;
        pointerEvents: "none";
    };
}, HTMLElement>;
export declare const I18nManager: Primitives['I18nManager'];
export declare const Platform: Primitives['Platform'];
export declare const focusSelectedTab: undefined;
export declare const hideSearchKeyboard: ((row: ComponentRef<Primitives['View']>, restoring?: boolean) => boolean) | undefined;
type LinkProps = ComponentPropsWithoutRef<Primitives['Pressable']> & {
    href?: string;
};
type LinkComponent = ForwardRefExoticComponent<LinkProps & RefAttributes<ComponentRef<Primitives['Pressable']>>>;
export declare const Pressable: LinkComponent;
export declare const ScrollView: Primitives['ScrollView'];
export declare const StyleSheet: Primitives['StyleSheet'];
type TextProps = ComponentProps<typeof web.Text>;
export declare function Text(props: TextProps): ReactElement;
export declare function enterKeyType(): 'enter';
export declare const TextInput: Primitives['TextInput'];
export declare const View: Primitives['View'];
export declare const useWindowDimensions: Primitives['useWindowDimensions'];
export {};
//# sourceMappingURL=navigationPrimitives.d.ts.map