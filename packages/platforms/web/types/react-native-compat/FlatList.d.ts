/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import React from 'react';
import type { ViewabilityConfig, ViewabilityConfigCallbackPair, ViewToken } from './vendor/react-native/ViewabilityHelper.js';
import { VirtualizedList } from './vendor/react-native/VirtualizedList/index.js';
import type { ViewProps } from '../rendering/View/index.js';
type ViewStyleProp = ViewProps['style'];
type RenderItemProps<ItemT> = {
    item: ItemT;
    index: number;
    separators: {
        highlight(): void;
        unhighlight(): void;
        updateProps(select: 'leading' | 'trailing', newProps: object): void;
    };
};
type RenderItemType<ItemT> = (props: RenderItemProps<ItemT>) => React.ReactNode;
type RequiredProps<ItemT> = {
    /**
     * An array (or array-like list) of items to render. Other data types can be
     * used by targeting VirtualizedList directly.
     */
    data?: ArrayLike<ItemT> | null;
};
type OptionalProps<ItemT> = {
    /**
     * Takes an item from `data` and renders it into the list.
     */
    renderItem?: RenderItemType<ItemT> | null;
    ListItemComponent?: React.ComponentType<RenderItemProps<ItemT>> | null;
    viewabilityConfig?: ViewabilityConfig | null;
    viewabilityConfigCallbackPairs?: readonly ViewabilityConfigCallbackPair[] | null;
    onViewableItemsChanged?: ViewabilityConfigCallbackPair['onViewableItemsChanged'] | null;
    /**
     * Optional custom style for multi-item rows generated when numColumns > 1.
     */
    columnWrapperStyle?: ViewStyleProp;
    extraData?: unknown;
    getItemLayout?: (data: ArrayLike<ItemT> | null, index: number) => {
        length: number;
        offset: number;
        index: number;
    };
    horizontal?: boolean | null;
    initialNumToRender?: number | null;
    initialScrollIndex?: number | null;
    inverted?: boolean | null;
    keyExtractor?: ((item: ItemT, index: number) => string) | null;
    numColumns?: number;
    removeClippedSubviews?: boolean;
    fadingEdgeLength?: number | null;
    strictMode?: boolean;
};
type FlatListProps<ItemT> = RequiredProps<ItemT> & OptionalProps<ItemT>;
type VirtualizedListProps = React.ComponentProps<typeof VirtualizedList>;
export type Props<ItemT> = Omit<VirtualizedListProps, 'getItem' | 'getItemCount' | 'getItemLayout' | 'renderItem' | 'keyExtractor'> & FlatListProps<ItemT>;
/**
 * A performant interface for rendering simple, flat lists, supporting the most handy features.
 */
declare class FlatList<ItemT> extends React.PureComponent<Props<ItemT>> {
    props: Props<ItemT>;
    _listRef: VirtualizedList | null;
    _virtualizedListPairs: Array<ViewabilityConfigCallbackPair>;
    constructor(props: Props<ItemT>);
    componentDidUpdate(prevProps: Props<ItemT>): void;
    _captureRef: (ref: VirtualizedList | null) => void;
    _checkProps(props: Props<ItemT>): void;
    _getItem: (data: ArrayLike<ItemT>, index: number) => ItemT | ItemT[] | null;
    _getItemCount: (data: ArrayLike<ItemT> | null) => number;
    _keyExtractor: (items: ItemT | ItemT[], index: number) => string;
    _pushMultiColumnViewable(arr: Array<ViewToken>, v: ViewToken): void;
    _createOnViewableItemsChanged(onViewableItemsChanged: ((info: {
        viewableItems: ViewToken[];
        changed: ViewToken[];
    }) => void) | null): (info: {
        viewableItems: ViewToken[];
        changed: ViewToken[];
    }) => void;
    _renderer: (ListItemComponent: OptionalProps<ItemT>['ListItemComponent'], renderItem: OptionalProps<ItemT>['renderItem'], columnWrapperStyle: ViewStyleProp | null, numColumns: number | undefined, _extraData: unknown) => {
        ListItemComponent: (info: RenderItemProps<ItemT | ItemT[]>) => string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
        renderItem?: undefined;
    } | {
        ListItemComponent?: undefined;
        renderItem: (info: RenderItemProps<ItemT | ItemT[]>) => string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
    };
    private previousRenderer?;
    _memoizedRenderer: (...inputs: Parameters<FlatList<ItemT>['_renderer']>) => {
        ListItemComponent: (info: RenderItemProps<ItemT | ItemT[]>) => string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
        renderItem?: undefined;
    } | {
        ListItemComponent?: undefined;
        renderItem: (info: RenderItemProps<ItemT | ItemT[]>) => string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | Iterable<React.ReactNode> | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | React.ReactPortal | null | undefined> | null | undefined;
    };
    render(): React.ReactNode;
}
export { FlatList };
export default FlatList;
//# sourceMappingURL=FlatList.d.ts.map