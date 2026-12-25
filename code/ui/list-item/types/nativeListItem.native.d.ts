import { type GetProps } from '@thestralui/web';
import type { ListItemBehaviorProps, ListItemFrame, useListItem } from './ListItem.js';
export declare function getNativeListItemProps(props: ListItemBehaviorProps, host: GetProps<typeof ListItemFrame>): ReturnType<typeof useListItem>['nativeProps'];
export declare function useChoiceFrame(customChoice: boolean, host: GetProps<typeof ListItemFrame> & Pick<ListItemBehaviorProps, 'onLayout'>): (Pick<GetProps<typeof ListItemFrame>, 'flexDirection' | 'alignItems' | 'paddingInline'> & Pick<ListItemBehaviorProps, 'onLayout'>) | undefined;
//# sourceMappingURL=nativeListItem.native.d.ts.map