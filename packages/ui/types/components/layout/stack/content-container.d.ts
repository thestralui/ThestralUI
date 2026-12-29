import { type RNThestralUIViewNonStyleProps } from '../../../styling/types/native-view.js';
import { type StackStyleBase, type StaticConfigPublic, type TamaDefer, type ThestralUIComponent, type ThestralUIElement } from '../../../styling/types/types.js';
import type { ReactNode } from 'react';
type ContainerProps = Omit<RNThestralUIViewNonStyleProps, 'children' | 'rel' | 'download'> & {
    children?: ReactNode;
    rel?: string;
    download?: boolean | string;
};
export declare const ContentContainer: ThestralUIComponent<TamaDefer, ThestralUIElement, ContainerProps, StackStyleBase, {}, StaticConfigPublic>;
export {};
//# sourceMappingURL=content-container.d.ts.map