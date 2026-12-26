import { View } from '@thestralui/core';
import type { RefProp, ThestralUIElement } from '@thestralui/core';
import { View as NativeView } from 'react-native';
import type { GlassProps } from './types.js';
export declare const SolidFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("react").Component<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & RefProp<ThestralUIElement> & {
    materialColor?: GlassProps['tint'];
    solidColor?: GlassProps['surface'];
    opaqueTint?: string;
    glassEffectStyle?: GlassProps['glassStyle'];
    isInteractive?: boolean;
    nativePressFeedback?: boolean;
    tint?: string;
    blurMethod?: string;
    blurOverlay?: GlassProps['tint'];
    blurTarget?: {
        current: NativeView;
    };
    intensity?: number;
    minimumTitleInset?: number;
    renderInsetTitle?: (padding: React.ComponentProps<typeof View>['style']) => React.ReactNode;
}, any, any> | import("@thestralui/react-native-types").ViewInstance | (HTMLElement & import("@thestralui/core").ThestralUIElementMethods), Omit<import("@thestralui/core").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & RefProp<ThestralUIElement> & {
    materialColor?: GlassProps['tint'];
    solidColor?: GlassProps['surface'];
    opaqueTint?: string;
    glassEffectStyle?: GlassProps['glassStyle'];
    isInteractive?: boolean;
    nativePressFeedback?: boolean;
    tint?: string;
    blurMethod?: string;
    blurOverlay?: GlassProps['tint'];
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
export declare function FallbackGlass(props: Parameters<typeof FallbackGlassContent>[0]): import("react").JSX.Element | null;
declare function FallbackGlassContent({ glassStyle, tint, opaqueTint, interactive, surface, materialAppearance, children, ref, ...rest }: GlassProps & RefProp<ThestralUIElement>): import("react").JSX.Element;
export {};
//# sourceMappingURL=sameStyleSurface.native.d.ts.map