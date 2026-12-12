import { type GetProps, type RNThestralUIViewNonStyleProps, type StackStyleBase, type StaticConfigPublic, type TamaDefer, type ThestralUIComponent, type ThestralUIElement } from '@thestralui/core';
import type { ReactNode } from 'react';
type ContainerProps = Omit<RNThestralUIViewNonStyleProps, 'children' | 'rel' | 'download'> & {
    children?: ReactNode;
    rel?: string;
    download?: boolean | string;
};
export declare const KeyboardAvoidingView: ThestralUIComponent<TamaDefer, ThestralUIElement, ContainerProps, StackStyleBase, {
    includeBottomSafeArea?: boolean;
}, StaticConfigPublic>;
export type KeyboardAvoidingViewProps = GetProps<typeof KeyboardAvoidingView>;
export {};
//# sourceMappingURL=KeyboardAvoidingView.d.ts.map