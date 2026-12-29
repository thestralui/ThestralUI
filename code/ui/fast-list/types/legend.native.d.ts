import type { LegendListRef } from '@legendapp/list/react-native';
export { LegendList as List, useIsLastItem, type LegendListProps as ListProps, type LegendListRef as ListRef, } from '@legendapp/list/react-native';
export declare function observeScrollRequests<Handle extends Pick<LegendListRef, 'scrollToIndex' | 'scrollToOffset'>>(handle: Handle, claim: (offset?: number) => void, verifyFirstIndex: boolean): Handle;
//# sourceMappingURL=legend.native.d.ts.map