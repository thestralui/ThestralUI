import { type ReactNode } from 'react';
import { type GetProps } from '@thestralui/web';
import type { ListItemBehaviorProps, ListItemFrame, useListItem } from './ListItem.js';
export declare const accessoryRow: {
    frame: {
        minHeight: number;
        paddingBlock: number;
    };
    title: {
        fontFamily: "System";
        fontSize: 17;
        lineHeight: number;
    };
    labelColor: import("react-native").NativeColorValue;
} | undefined;
export declare function getNativeListItemProps(props: ListItemBehaviorProps, host: GetProps<typeof ListItemFrame>): ReturnType<typeof useListItem>['nativeProps'];
type RowFrame = GetProps<typeof ListItemFrame> & Pick<ListItemBehaviorProps, 'onLayout'>;
export declare function useChoiceFrame(customChoice: boolean, host: RowFrame, { title, subTitle, children }: ListItemBehaviorProps, canWrap: boolean): {
    frame: Pick<RowFrame, 'flexDirection' | 'alignItems' | 'paddingInline' | 'maxHeight' | 'onLayout' | 'accessibilityLabel'>;
    wrapLabels?: (labels: ReactNode) => ReactNode;
} | undefined;
export {};
//# sourceMappingURL=nativeListItem.native.d.ts.map