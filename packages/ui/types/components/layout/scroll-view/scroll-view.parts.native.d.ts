import type { GetProps, StylePiece, StackStyleBase, TamaDefer, ThestralUIComponent, ThestralUIComponentPropsBaseBase } from '../../../styling/types/types.js';
import type { GetRef } from '../../../styling/types/GetRef.js';
import React from 'react';
import { type ScrollViewInstance, type ScrollViewProps as ReactNativeScrollViewProps } from '../../../styling/ports/native-host.js';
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
//# sourceMappingURL=scroll-view.parts.native.d.ts.map