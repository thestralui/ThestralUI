import { View } from '@thestralui/core';
import type { GetProps, RefProp, ThestralUIElement } from '@thestralui/core';
import { type ComponentType } from 'react';
import { View as NativeView } from 'react-native';
import type { GlassProps } from './types.js';
type MaterialProps = GetProps<typeof View> & RefProp<ThestralUIElement> & {
    materialColor?: GlassProps['tint'];
    opaqueTint?: string;
    glassEffectStyle?: GlassProps['glassStyle'];
    isInteractive?: boolean;
    tint?: string;
    blurMethod?: string;
    blurTarget?: {
        current: NativeView;
    };
    intensity?: number;
    minimumTitleInset?: number;
    renderInsetTitle?: (padding: React.ComponentProps<typeof View>['style']) => React.ReactNode;
};
export declare function materialFrame(Host: ComponentType<any>, inlineProps: string[], trackSquare?: boolean, liquid?: boolean): import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("react").Component<MaterialProps, any, any> | import("@thestralui/react-native-types").ViewInstance | (HTMLElement & import("@thestralui/core").ThestralUIElementMethods), import("@thestralui/core").ThestralUIComponentPropsBaseBase & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & RefProp<ThestralUIElement> & {
    materialColor?: GlassProps['tint'];
    opaqueTint?: string;
    glassEffectStyle?: GlassProps['glassStyle'];
    isInteractive?: boolean;
    tint?: string;
    blurMethod?: string;
    blurTarget?: {
        current: NativeView;
    };
    intensity?: number;
    minimumTitleInset?: number;
    renderInsetTitle?: (padding: React.ComponentProps<typeof View>['style']) => React.ReactNode;
}, import("@thestralui/core").StackStyleBase, {}, {
    ownsNativeRadius: true;
    ownsNativePress?: string | undefined;
    inlineProps: Set<string>;
}>;
export declare function resolveInset(value: unknown, minimum?: number): number | undefined;
export declare const PlainFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("react").Component<MaterialProps, any, any> | import("@thestralui/react-native-types").ViewInstance | (HTMLElement & import("@thestralui/core").ThestralUIElementMethods), import("@thestralui/core").ThestralUIComponentPropsBaseBase & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & RefProp<ThestralUIElement> & {
    materialColor?: GlassProps['tint'];
    opaqueTint?: string;
    glassEffectStyle?: GlassProps['glassStyle'];
    isInteractive?: boolean;
    tint?: string;
    blurMethod?: string;
    blurTarget?: {
        current: NativeView;
    };
    intensity?: number;
    minimumTitleInset?: number;
    renderInsetTitle?: (padding: React.ComponentProps<typeof View>['style']) => React.ReactNode;
}, import("@thestralui/core").StackStyleBase, {}, {
    ownsNativeRadius: true;
    ownsNativePress?: string | undefined;
    inlineProps: Set<string>;
}>;
export {};
//# sourceMappingURL=materialFrame.native.d.ts.map