import { type RNThestralUIViewNonStyleProps, type StackStyleBase, type StaticConfigPublic, type TamaDefer, type ThestralUIComponent, type ThestralUIElement } from '@thestralui/core';
import type { ReactNode } from 'react';
type ContainerProps = Omit<RNThestralUIViewNonStyleProps, 'children' | 'rel' | 'download'> & {
    children?: ReactNode;
    rel?: string;
    download?: boolean | string;
};
export declare const ContentContainer: ThestralUIComponent<TamaDefer, ThestralUIElement, ContainerProps, StackStyleBase, {}, StaticConfigPublic>;
export {};
//# sourceMappingURL=ContentContainer.d.ts.map