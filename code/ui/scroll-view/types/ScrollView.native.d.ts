import type { GetProps, GetRef, StylePiece, StackStyleBase, TamaDefer, ThestralUIComponent, ThestralUIComponentPropsBaseBase } from '@thestralui/web';
import React from 'react';
import { type ScrollViewInstance, type ScrollViewProps as ReactNativeScrollViewProps } from 'react-native';
type NativeScrollViewProps = Omit<ReactNativeScrollViewProps, 'contentContainerStyle'> & {
    contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle'];
};
export declare const ScrollView: ThestralUIComponent<TamaDefer, ScrollViewInstance, Omit<ThestralUIComponentPropsBaseBase, 'children'> & NativeScrollViewProps & React.RefAttributes<ScrollViewInstance>, StackStyleBase, {}, {
    neverFlatten: true;
}>;
export type ScrollView = GetRef<typeof ScrollView>;
export type ScrollViewProps = Omit<GetProps<typeof ScrollView>, 'contentContainerStyle'> & {
    contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle'];
};
export {};
//# sourceMappingURL=ScrollView.native.d.ts.map