import type { ReactNode } from 'react';
import { Text as BaseText } from '@thestralui/ui/styling/Text';
import { View as BaseView } from '@thestralui/ui/styling/View';
import type { TextProps, ViewProps, ThestralUIComponent, TextNonStyleProps, TextStylePropsBase, StackNonStyleProps, StackStyleBase } from '../styling/index.js';
type WithChildren<Props> = Omit<Props, 'children'> & {
    children?: ReactNode;
};
export type View = BaseView;
export declare const View: ThestralUIComponent<WithChildren<ViewProps>, View, WithChildren<StackNonStyleProps>, StackStyleBase>;
export type Text = BaseText;
export declare const Text: ThestralUIComponent<WithChildren<TextProps>, Text, WithChildren<TextNonStyleProps>, TextStylePropsBase>;
export {};
//# sourceMappingURL=Hosts.d.ts.map