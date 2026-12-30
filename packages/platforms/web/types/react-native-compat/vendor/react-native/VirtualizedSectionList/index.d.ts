/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import * as React from 'react';
declare class VirtualizedSectionList extends React.PureComponent {
    _listRef: any;
    static defaultProps: {
        data: never[];
        key: null;
        renderItem: null;
        ItemSeparatorComponent: null;
        keyExtractor: null;
    };
    scrollToLocation(params: any): void;
    getListRef(): any;
    render(): React.JSX.Element;
    _getItem(props: any, sections: any, index: any): any;
    _keyExtractor: (item: any, index: any) => any;
    _defaultKeyExtractor: (item: any, index: any) => any;
    _captureRef: (ref: any) => void;
    _renderItem: (itemCount: any) => ({ item, index }: {
        index: any;
        item: any;
    }) => any;
    _defaultRenderItem: ({ item }: {
        item: any;
    }) => null;
    _onViewableItemsChanged: (info: any) => void;
}
export { VirtualizedSectionList };
export default VirtualizedSectionList;
//# sourceMappingURL=index.d.ts.map