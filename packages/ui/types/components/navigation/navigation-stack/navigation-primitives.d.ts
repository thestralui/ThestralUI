import { webNavigation as web } from '../../../styling/ports/web-navigation.js';
export { I18nManager, Platform, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, } from '../../../styling/ports/web-navigation.js';
import { type ComponentProps, type ComponentPropsWithoutRef, type ComponentRef, type ForwardRefExoticComponent, type RefAttributes, type ReactElement } from 'react';
type Primitives = typeof web;
export declare function useVoiceOver(): boolean;
export declare function PortraitImage({ uri, onError, }: {
    uri: string;
    onError: () => void;
}): ReactElement;
export declare const hideSearchKeyboard: ((row: ComponentRef<Primitives['View']>, restoring?: boolean) => boolean) | undefined;
type LinkProps = ComponentPropsWithoutRef<Primitives['Pressable']> & {
    href?: string;
    render?: ReactElement;
};
type LinkComponent = ForwardRefExoticComponent<LinkProps & RefAttributes<ComponentRef<Primitives['Pressable']>>>;
export declare const Pressable: LinkComponent;
type TextProps = ComponentProps<typeof web.Text>;
export declare function Text(props: TextProps): ReactElement;
export declare function enterKeyType(): 'enter';
//# sourceMappingURL=navigation-primitives.d.ts.map