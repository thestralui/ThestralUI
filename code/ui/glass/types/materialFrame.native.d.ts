import { styled, View } from '@thestralui/core';
import type { GetProps, ThestralUIElement, RefProp } from '@thestralui/core';
import { type ComponentType } from 'react';
import { type View as NativeView } from 'react-native';
import type { GlassProps } from './types.js';
type MaterialProps = GetProps<typeof View> & RefProp<ThestralUIElement> & {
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
};
type MaterialFrame = ReturnType<typeof styled<ComponentType<MaterialProps>, {
    ownsNativeRadius: true;
    ownsNativePress?: string;
    inlineProps: Set<string>;
}, {}>>;
export declare function materialFrame(Host: ComponentType<any>, inlineProps: string[], trackSquare?: boolean, liquid?: boolean, defaultOverflow?: 'visible' | 'hidden', bridgeCorners?: boolean): MaterialFrame;
export {};
//# sourceMappingURL=materialFrame.native.d.ts.map