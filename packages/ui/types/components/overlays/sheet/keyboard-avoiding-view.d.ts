import { type RNThestralUIViewNonStyleProps } from '../../../styling/types/native-view.js';
import { type GetProps, type StackStyleBase, type StaticConfigPublic, type TamaDefer, type ThestralUIComponent, type ThestralUIElement } from '../../../styling/types/types.js';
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
//# sourceMappingURL=keyboard-avoiding-view.d.ts.map