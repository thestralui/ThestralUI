/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import * as React from 'react';
declare class CellRenderer extends React.Component {
    state: {
        separatorProps: {
            highlighted: boolean;
            leadingItem: any;
        };
    };
    static getDerivedStateFromProps(props: any, prevState: any): {
        separatorProps: any;
    };
    _separators: {
        highlight: () => void;
        unhighlight: () => void;
        updateProps: (select: any, newProps: any) => void;
    };
    updateSeparatorProps(newProps: any): void;
    componentWillUnmount(): void;
    _onLayout: (nativeEvent: any) => void;
    _renderElement(renderItem: any, ListItemComponent: any, item: any, index: any): any;
    render(): React.JSX.Element;
}
export default CellRenderer;
export { CellRenderer };
//# sourceMappingURL=VirtualizedListCellRenderer.d.ts.map