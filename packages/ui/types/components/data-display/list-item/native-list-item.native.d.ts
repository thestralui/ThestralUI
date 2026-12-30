import { type ReactNode } from 'react';
import { type GetProps } from '../../../styling/types/types.js';
import type { ListItemBehaviorProps, ListItemFrame, useListItem } from './list-item.parts.js';
export declare function getAccessoryRow(): {
    frame: {
        minHeight: number;
        paddingBlock: number;
    };
    title: {
        fontFamily: "System";
        fontSize: 17;
        lineHeight: number;
    };
    readonly labelColor: string | number | import("../../../styling/types/native/index.js").NativeColorValue;
} | undefined;
export declare function getNativeListItemProps(props: ListItemBehaviorProps, host: GetProps<typeof ListItemFrame>): ReturnType<typeof useListItem>['nativeProps'];
type RowFrame = GetProps<typeof ListItemFrame> & Pick<ListItemBehaviorProps, 'onLayout'>;
export declare function useChoiceFrame(customChoice: boolean, host: RowFrame, { title, subTitle, children }: ListItemBehaviorProps, canWrap: boolean): {
    frame: Pick<RowFrame, 'flexDirection' | 'alignItems' | 'paddingInline' | 'maxHeight' | 'onLayout' | 'accessibilityLabel'>;
    wrapLabels?: (labels: ReactNode) => ReactNode;
} | undefined;
export {};
//# sourceMappingURL=native-list-item.native.d.ts.map