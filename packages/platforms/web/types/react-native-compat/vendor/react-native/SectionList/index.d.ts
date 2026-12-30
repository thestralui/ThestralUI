/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import * as React from 'react';
declare class SectionList extends React.PureComponent {
    _wrapperListRef: any;
    scrollToLocation(params: any): void;
    recordInteraction(): void;
    flashScrollIndicators(): void;
    getScrollResponder(): any;
    getScrollableNode(): any;
    setNativeProps(props: any): void;
    render(): React.JSX.Element;
    _captureRef: (ref: any) => void;
    _getItem: (sections: any, index: any) => any;
    _getItemCount: (sections: any) => any;
    _keyExtractor: (item: any, index: any) => any;
    _defaultKeyExtractor: (item: any, index: any) => any;
    _renderItem: ({ item, index, section }: {
        index: any;
        item: any;
        section: any;
    }) => any;
    _defaultRenderItem: ({ item }: {
        item: any;
    }) => null;
}
export { SectionList };
export default SectionList;
//# sourceMappingURL=index.d.ts.map