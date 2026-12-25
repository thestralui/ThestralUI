import type { GetProps, GetRef, StylePiece } from '@thestralui/web';
import React from 'react';
import { type ScrollViewInstance, type ScrollViewProps as ReactNativeScrollViewProps } from 'react-native';
export declare const ScrollView: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ScrollViewInstance, import("@thestralui/web").ThestralUIComponentPropsBaseBase & Omit<ReactNativeScrollViewProps, "contentContainerStyle"> & {
    contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle'];
} & React.RefAttributes<ScrollViewInstance>, import("@thestralui/web").StackStyleBase, {}, {
    neverFlatten: true;
}>;
export type ScrollView = GetRef<typeof ScrollView>;
export type ScrollViewProps = Omit<GetProps<typeof ScrollView>, 'contentContainerStyle'> & {
    contentContainerStyle?: StylePiece | ReactNativeScrollViewProps['contentContainerStyle'];
};
//# sourceMappingURL=ScrollView.native.d.ts.map